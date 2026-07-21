import type {
  CloudDiscoveryProvider,
  DiscoveredResource,
  ResourceMetrics,
  ResourceType,
  Environment,
} from '@greenops/shared';

interface AzureVM {
  id: string;
  name: string;
  type: string;
  location: string;
  properties: {
    provisioningState?: string;
    hardwareProfile?: { vmSize?: string };
    storageProfile?: {
      osDisk?: { diskSizeGB?: number };
      dataDisks?: Array<{ diskSizeGB?: number }>;
    };
    networkProfile?: {
      networkInterfaces?: Array<{ id?: string }>;
    };
    osProfile?: {
      computerName?: string;
      adminUsername?: string;
    };
    availabilitySet?: { id?: string };
    powerState?: string;
  };
  tags?: Record<string, string>;
}

interface AzureDisk {
  id: string;
  name: string;
  properties: {
    diskSizeGB?: number;
    provisioningState?: string;
    ownerID?: string; // Attached VM
    diskState?: string;
  };
  tags?: Record<string, string>;
}

interface AzurePublicIP {
  id: string;
  name: string;
  properties: {
    ipAddress?: string;
    publicAllocationMethod?: string;
    ipConfiguration?: { id?: string };
  };
  tags?: Record<string, string>;
}

export class AzureDiscoveryProvider implements CloudDiscoveryProvider {
  readonly provider = 'AZURE' as const;

  private tokenCache: { token: string; expiresAt: number } | null = null;

  private async getAccessToken(): Promise<string> {
    if (this.tokenCache && Date.now() < this.tokenCache.expiresAt) {
      return this.tokenCache.token;
    }

    const tenantId = process.env.AZURE_TENANT_ID;
    const clientId = process.env.AZURE_CLIENT_ID;
    const clientSecret = process.env.AZURE_CLIENT_SECRET;

    const resp = await fetch(
      `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: clientId!,
          client_secret: clientSecret!,
          scope: 'https://management.azure.com/.default',
        }),
      },
    );

    const data = (await resp.json()) as { access_token: string; expires_in: number };
    this.tokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + data.expires_in * 1000 - 60000,
    };
    return this.tokenCache.token;
  }

  private async azureFetch(path: string, apiVersion = '2024-03-01'): Promise<unknown> {
    const token = await this.getAccessToken();
    const url = `https://management.azure.com${path}${path.includes('?') ? '&' : '?'}api-version=${apiVersion}`;

    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return resp.json();
  }

  async discoverResources(accountId: string, region: string): Promise<DiscoveredResource[]> {
    const resources: DiscoveredResource[] = [];
    const subscriptionIds = (process.env.AZURE_SUBSCRIPTION_IDS ?? '').split(',').filter(Boolean);

    for (const subId of subscriptionIds) {
      try {
        const vms = await this.discoverVMs(subId, accountId, region);
        resources.push(...vms);

        const disks = await this.discoverDisks(subId, accountId, region);
        resources.push(...disks);

        const publicIPs = await this.discoverPublicIPs(subId, accountId, region);
        resources.push(...publicIPs);
      } catch (err) {
        console.error(`[Azure] Failed discovery in sub ${subId}:`, err);
      }
    }

    return resources;
  }

  private async discoverVMs(subId: string, accountId: string, region: string): Promise<DiscoveredResource[]> {
    const resp = (await this.azureFetch(
      `/subscriptions/${subId}/providers/Microsoft.Compute/virtualMachines`,
    )) as { value?: AzureVM[] };

    return (resp.value ?? [])
      .filter((vm) => !region || vm.location === region)
      .map((vm) => ({
        externalId: vm.id,
        name: vm.name,
        provider: 'AZURE' as const,
        resourceType: 'COMPUTE_VM' as ResourceType,
        service: 'compute',
        region: vm.location,
        accountId,
        environment: this.inferEnvironment(vm.tags ?? {}),
        status: this.mapVMStatus(vm.properties.provisioningState),
        tags: vm.tags ?? {},
        metadata: {
          vmSize: vm.properties.hardwareProfile?.vmSize,
          provisioningState: vm.properties.provisioningState,
          osDiskSize: vm.properties.storageProfile?.osDisk?.diskSizeGB,
          dataDiskCount: vm.properties.storageProfile?.dataDisks?.length ?? 0,
        },
      }));
  }

  private async discoverDisks(subId: string, accountId: string, region: string): Promise<DiscoveredResource[]> {
    const resp = (await this.azureFetch(
      `/subscriptions/${subId}/providers/Microsoft.Compute/disks`,
    )) as { value?: AzureDisk[] };

    return (resp.value ?? [])
      .filter((d) => !region || d.name.includes(region) || !d.properties.ownerID)
      .map((disk) => ({
        externalId: disk.id,
        name: disk.name,
        provider: 'AZURE' as const,
        resourceType: 'STORAGE_BLOCK' as ResourceType,
        service: 'disk',
        region,
        accountId,
        environment: this.inferEnvironment(disk.tags ?? {}),
        status: disk.properties.ownerID ? 'RUNNING' : 'STOPPED',
        storageBytes: (disk.properties.diskSizeGB ?? 0) * 1024 * 1024 * 1024,
        tags: disk.tags ?? {},
        metadata: {
          diskSizeGB: disk.properties.diskSizeGB,
          provisioningState: disk.properties.provisioningState,
          diskState: disk.properties.diskState,
          attachedTo: disk.properties.ownerID,
        },
      }));
  }

  private async discoverPublicIPs(subId: string, accountId: string, region: string): Promise<DiscoveredResource[]> {
    const resp = (await this.azureFetch(
      `/subscriptions/${subId}/providers/Microsoft.Network/publicIPAddresses`,
    )) as { value?: AzurePublicIP[] };

    return (resp.value ?? [])
      .filter((ip) => !ip.properties.ipConfiguration)
      .map((ip) => ({
        externalId: ip.id,
        name: ip.name,
        provider: 'AZURE' as const,
        resourceType: 'NETWORK_DNS' as ResourceType,
        service: 'network',
        region,
        accountId,
        environment: this.inferEnvironment(ip.tags ?? {}),
        status: 'STOPPED',
        tags: ip.tags ?? {},
        metadata: {
          ipAddress: ip.properties.ipAddress,
          allocationMethod: ip.properties.publicAllocationMethod,
        },
      }));
  }

  async getResourceMetrics(_externalId: string, _region: string, _hours: number): Promise<ResourceMetrics[]> {
    // Azure Monitor API integration
    // GET /subscriptions/{sub}/providers/Microsoft.Insights/metrics
    return [];
  }

  async estimateCost(_resourceId: string, _region: string): Promise<number> {
    return 45; // Placeholder - use Azure Retail Prices API in production
  }

  async stopInstance(resourceId: string, _region: string): Promise<void> {
    await this.azureFetch(`${resourceId}/deallocate`, '2024-03-01');
  }

  async terminateInstance(resourceId: string, _region: string): Promise<void> {
    await this.azureFetch(resourceId, '2024-03-01');
  }

  async resizeInstance(_resourceId: string, _region: string, _targetType: string): Promise<void> {
    // Requires stop -> update -> start
    throw new Error('Azure resize: stop VM, PATCH vmSize, then start');
  }

  async deleteResource(resourceId: string, _region: string): Promise<void> {
    await this.azureFetch(resourceId, '2024-03-01');
  }

  async pauseSchedule(_resourceId: string, _region: string): Promise<void> {
    throw new Error('Azure auto-shutdown via DevTest Labs or Logic Apps');
  }

  private inferEnvironment(tags: Record<string, string>): Environment {
    const envTag = (tags.Environment ?? tags.environment ?? tags.Stage ?? '').toLowerCase();
    if (['production', 'prod'].includes(envTag)) return 'PRODUCTION';
    if (['staging', 'stage', 'stg'].includes(envTag)) return 'STAGING';
    if (['development', 'dev'].includes(envTag)) return 'DEVELOPMENT';
    if (['sandbox', 'sbx'].includes(envTag)) return 'SANDBOX';
    return 'UNKNOWN';
  }

  private mapVMStatus(state?: string): 'RUNNING' | 'STOPPED' | 'TERMINATED' | 'UNKNOWN' {
    if (state === 'succeeded') return 'RUNNING';
    if (state === 'stopped') return 'STOPPED';
    return 'UNKNOWN';
  }
}
