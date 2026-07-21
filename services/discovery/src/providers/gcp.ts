import type {
  CloudDiscoveryProvider,
  DiscoveredResource,
  ResourceMetrics,
  ResourceType,
  Environment,
} from '@greenops/shared';

interface GCPInstance {
  id: string;
  name: string;
  zone: string;
  machineType: string;
  status: string;
  networkInterfaces?: Array<{
    network: string;
    networkIP: string;
    accessConfigs?: Array<{ natIP?: string }>;
  }>;
  disks?: Array<{
    source: string;
    boot: boolean;
    autoDelete: boolean;
    diskSizeGb: number;
  }>;
  labels?: Record<string, string>;
  metadata?: { items?: Array<{ key: string; value: string }> };
  creationTimestamp: string;
}

export class GCPDiscoveryProvider implements CloudDiscoveryProvider {
  readonly provider = 'GCP' as const;

  private tokenCache: { token: string; expiresAt: number } | null = null;

  private async getAccessToken(): Promise<string> {
    if (this.tokenCache && Date.now() < this.tokenCache.expiresAt) {
      return this.tokenCache.token;
    }

    const keyPath = process.env.GCP_SERVICE_ACCOUNT_KEY_PATH;
    if (!keyPath) throw new Error('GCP_SERVICE_ACCOUNT_KEY_PATH not set');

    const fs = await import('fs');
    const key = JSON.parse(fs.readFileSync(keyPath, 'utf-8'));

    const now = Math.floor(Date.now() / 1000);
    const jwt = await this.createJWT(key, now);

    const resp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });

    const data = (await resp.json()) as { access_token: string; expires_in: number };
    this.tokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + data.expires_in * 1000 - 60000,
    };
    return this.tokenCache.token;
  }

  private async createJWT(key: Record<string, string>, iat: number): Promise<string> {
    // Simplified JWT creation - use a JWT library in production
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({
      iss: key.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: 'https://oauth2.googleapis.com/token',
      exp: iat + 3600,
      iat,
    })).toString('base64url');

    const crypto = await import('crypto');
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(`${header}.${payload}`);
    const signature = sign.sign(key.private_key, 'base64url');

    return `${header}.${payload}.${signature}`;
  }

  private async gcpFetch(path: string, projectId: string): Promise<unknown> {
    const token = await this.getAccessToken();
    const url = `https://compute.googleapis.com/compute/v1/projects/${projectId}${path}`;

    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return resp.json();
  }

  async discoverResources(_accountId: string, region: string): Promise<DiscoveredResource[]> {
    const resources: DiscoveredResource[] = [];
    const projectIds = (process.env.GCP_PROJECT_IDS ?? '').split(',').filter(Boolean);

    for (const projectId of projectIds) {
      try {
        const instances = await this.discoverInstances(projectId, region);
        resources.push(...instances);

        const disks = await this.discoverDisks(projectId, region);
        resources.push(...disks);

        const addresses = await this.discoverAddresses(projectId, region);
        resources.push(...addresses);
      } catch (err) {
        console.error(`[GCP] Failed discovery in project ${projectId}:`, err);
      }
    }

    return resources;
  }

  private async discoverInstances(projectId: string, region: string): Promise<DiscoveredResource[]> {
    const resp = (await this.gcpFetch(
      `/aggregated/instances`,
      projectId,
    )) as { items?: Record<string, { instances?: GCPInstance[] }> };

    const resources: DiscoveredResource[] = [];

    for (const [zone, data] of Object.entries(resp.items ?? {})) {
      if (region && !zone.includes(region)) continue;

      for (const instance of data.instances ?? []) {
        resources.push({
          externalId: instance.id,
          name: instance.name,
          provider: 'GCP',
          resourceType: 'COMPUTE_VM',
          service: 'compute',
          region: zone.split('-').slice(0, 2).join('-'),
          accountId: projectId,
          environment: this.inferEnvironment(instance.labels ?? {}),
          status: this.mapGCPStatus(instance.status),
          tags: instance.labels ?? {},
          metadata: {
            machineType: instance.machineType,
            zone,
            status: instance.status,
            creationTime: instance.creationTimestamp,
            bootDisk: instance.disks?.find((d) => d.boot)?.diskSizeGb,
            internalIP: instance.networkInterfaces?.[0]?.networkIP,
            externalIP: instance.networkInterfaces?.[0]?.accessConfigs?.[0]?.natIP,
          },
        });
      }
    }

    return resources;
  }

  private async discoverDisks(projectId: string, region: string): Promise<DiscoveredResource[]> {
    const resp = (await this.gcpFetch(
      `/aggregated/disks`,
      projectId,
    )) as { items?: Record<string, { disks?: Array<{
      id: string;
      name: string;
      sizeGb: number;
      status: string;
      users?: string[];
      labels?: Record<string, string>;
      type?: string;
    }> }> };

    const resources: DiscoveredResource[] = [];

    for (const [zone, data] of Object.entries(resp.items ?? {})) {
      if (region && !zone.includes(region)) continue;

      for (const disk of data.disks ?? []) {
        resources.push({
          externalId: disk.id,
          name: disk.name,
          provider: 'GCP',
          resourceType: 'STORAGE_BLOCK',
          service: 'disk',
          region: zone.split('-').slice(0, 2).join('-'),
          accountId: projectId,
          environment: this.inferEnvironment(disk.labels ?? {}),
          status: (disk.users?.length ?? 0) > 0 ? 'RUNNING' : 'STOPPED',
          storageBytes: disk.sizeGb * 1024 * 1024 * 1024,
          tags: disk.labels ?? {},
          metadata: {
            sizeGb: disk.sizeGb,
            status: disk.status,
            attachedTo: disk.users,
            diskType: disk.type,
          },
        });
      }
    }

    return resources;
  }

  private async discoverAddresses(projectId: string, region: string): Promise<DiscoveredResource[]> {
    const resp = (await this.gcpFetch(
      `/aggregated/addresses`,
      projectId,
    )) as { items?: Record<string, { addresses?: Array<{
      id: string;
      name: string;
      address: string;
      status: string;
      users?: string[];
    }> }> };

    const resources: DiscoveredResource[] = [];

    for (const [zone, data] of Object.entries(resp.items ?? {})) {
      if (region && !zone.includes(region)) continue;

      for (const addr of data.addresses ?? []) {
        if ((addr.users?.length ?? 0) === 0) {
          resources.push({
            externalId: addr.id,
            name: addr.name,
            provider: 'GCP',
            resourceType: 'NETWORK_DNS',
            service: 'compute',
            region: zone.split('-').slice(0, 2).join('-'),
            accountId: projectId,
            environment: 'UNKNOWN',
            status: 'STOPPED',
            metadata: { ip: addr.address, status: addr.status },
          });
        }
      }
    }

    return resources;
  }

  async getResourceMetrics(_externalId: string, _region: string, _hours: number): Promise<ResourceMetrics[]> {
    return []; // Use GCP Cloud Monitoring API
  }

  async estimateCost(_resourceId: string, _region: string): Promise<number> {
    return 40; // Placeholder - use GCP Cloud Billing API
  }

  async stopInstance(resourceId: string, region: string): Promise<void> {
    const projectIds = (process.env.GCP_PROJECT_IDS ?? '').split(',');
    const zone = `${region}-a`;
    for (const project of projectIds) {
      await this.gcpFetch(`/zones/${zone}/instances/${resourceId}/stop`, project);
    }
  }

  async terminateInstance(resourceId: string, region: string): Promise<void> {
    const projectIds = (process.env.GCP_PROJECT_IDS ?? '').split(',');
    const zone = `${region}-a`;
    for (const project of projectIds) {
      await this.gcpFetch(`/zones/${zone}/instances/${resourceId}`, project);
    }
  }

  async resizeInstance(_resourceId: string, _region: string, _targetType: string): Promise<void> {
    throw new Error('GCP resize: setMachineType while stopped');
  }

  async deleteResource(resourceId: string, _region: string): Promise<void> {
    await this.terminateInstance(resourceId, _region);
  }

  async pauseSchedule(_resourceId: string, _region: string): Promise<void> {
    throw new Error('GCP pause: use Compute Engine Scheduler');
  }

  private inferEnvironment(labels: Record<string, string>): Environment {
    const envLabel = (labels.environment ?? labels.env ?? labels.stage ?? '').toLowerCase();
    if (['production', 'prod'].includes(envLabel)) return 'PRODUCTION';
    if (['staging', 'stage', 'stg'].includes(envLabel)) return 'STAGING';
    if (['development', 'dev'].includes(envLabel)) return 'DEVELOPMENT';
    if (['sandbox', 'sbx'].includes(envLabel)) return 'SANDBOX';
    return 'UNKNOWN';
  }

  private mapGCPStatus(status: string): 'RUNNING' | 'STOPPED' | 'TERMINATED' | 'UNKNOWN' {
    switch (status) {
      case 'RUNNING': return 'RUNNING';
      case 'STOPPED':
      case 'SUSPENDED': return 'STOPPED';
      case 'TERMINATED': return 'TERMINATED';
      default: return 'UNKNOWN';
    }
  }
}
