import {
  EC2Client,
  DescribeInstancesCommand,
  GetMetricStatisticsCommand,
  DescribeVolumesCommand,
  DescribeAddressesCommand,
  StopInstancesCommand,
  TerminateInstancesCommand,
  type Instance,
  type Volume,
} from '@aws-sdk/client-ec2';
import { CloudWatchClient, GetMetricDataCommand } from '@aws-sdk/client-cloudwatch';
import type {
  CloudDiscoveryProvider,
  DiscoveredResource,
  ResourceMetrics,
  ResourceType,
  Environment,
} from '@greenops/shared';

export class AWSDiscoveryProvider implements CloudDiscoveryProvider {
  readonly provider = 'AWS' as const;

  private ec2Clients: Map<string, EC2Client> = new Map();
  private cwClients: Map<string, CloudWatchClient> = new Map();

  private getClient(region: string): EC2Client {
    if (!this.ec2Clients.has(region)) {
      this.ec2Clients.set(
        region,
        new EC2Client({
          region,
          credentials: process.env.AWS_ACCESS_KEY_ID
            ? {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
              }
            : undefined,
        }),
      );
    }
    return this.ec2Clients.get(region)!;
  }

  private getCWClient(region: string): CloudWatchClient {
    if (!this.cwClients.has(region)) {
      this.cwClients.set(
        region,
        new CloudWatchClient({
          region,
          credentials: process.env.AWS_ACCESS_KEY_ID
            ? {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
              }
            : undefined,
        }),
      );
    }
    return this.cwClients.get(region)!;
  }

  async discoverResources(_accountId: string, region: string): Promise<DiscoveredResource[]> {
    const client = this.getClient(region);
    const resources: DiscoveredResource[] = [];

    // ── EC2 Instances
    try {
      const instances = await this.describeInstances(client);
      for (const instance of instances) {
        resources.push(this.mapInstanceToResource(instance, region));
      }
    } catch (err) {
      console.error(`[AWS] Failed to discover instances in ${region}:`, err);
    }

    // ── EBS Volumes (unattached)
    try {
      const volumes = await this.describeVolumes(client);
      for (const vol of volumes) {
        resources.push(this.mapVolumeToResource(vol, region));
      }
    } catch (err) {
      console.error(`[AWS] Failed to discover volumes in ${region}:`, err);
    }

    // ── Elastic IPs (unassociated)
    try {
      const addresses = await this.describeAddresses(client);
      for (const addr of addresses) {
        resources.push(this.mapAddressToResource(addr, region));
      }
    } catch (err) {
      console.error(`[AWS] Failed to discover addresses in ${region}:`, err);
    }

    return resources;
  }

  private async describeInstances(client: EC2Client): Promise<Instance[]> {
    const instances: Instance[] = [];
    let nextToken: string | undefined;

    do {
      const resp = await client.send(
        new DescribeInstancesCommand({ NextToken: nextToken }),
      );
      for (const reservation of resp.Reservations ?? []) {
        for (const instance of reservation.Instances ?? []) {
          instances.push(instance);
        }
      }
      nextToken = resp.NextToken;
    } while (nextToken);

    return instances;
  }

  private async describeVolumes(client: EC2Client): Promise<Volume[]> {
    const volumes: Volume[] = [];
    let nextToken: string | undefined;

    do {
      const resp = await client.send(
        new DescribeVolumesCommand({ NextToken: nextToken }),
      );
      volumes.push(...(resp.Volumes ?? []));
      nextToken = resp.NextToken;
    } while (nextToken);

    return volumes;
  }

  private async describeAddresses(client: EC2Client) {
    const resp = await client.send(new DescribeAddressesCommand({}));
    return resp.Addresses ?? [];
  }

  async getResourceMetrics(
    _externalId: string,
    region: string,
    hours: number,
  ): Promise<ResourceMetrics[]> {
    const cwClient = this.getCWClient(region);
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - hours * 3600 * 1000);

    try {
      const resp = await cwClient.send(
        new GetMetricDataCommand({
          MetricDataQueries: [
            {
              Id: 'cpu',
              MetricStat: {
                Metric: {
                  Namespace: 'AWS/EC2',
                  MetricName: 'CPUUtilization',
                  Dimensions: [{ Name: 'InstanceId', Value: _externalId }],
                },
                Period: 3600,
                Stat: 'Average',
              },
            },
            {
              Id: 'networkIn',
              MetricStat: {
                Metric: {
                  Namespace: 'AWS/EC2',
                  MetricName: 'NetworkIn',
                  Dimensions: [{ Name: 'InstanceId', Value: _externalId }],
                },
                Period: 3600,
                Stat: 'Sum',
              },
            },
            {
              Id: 'networkOut',
              MetricStat: {
                Metric: {
                  Namespace: 'AWS/EC2',
                  MetricName: 'NetworkOut',
                  Dimensions: [{ Name: 'InstanceId', Value: _externalId }],
                },
                Period: 3600,
                Stat: 'Sum',
              },
            },
          ],
          StartTime: startTime,
          EndTime: endTime,
        }),
      );

      const metrics: ResourceMetrics[] = [];
      const results = resp.MetricDataResults ?? [];

      for (let i = 0; i < (results[0]?.Timestamps?.length ?? 0); i++) {
        metrics.push({
          timestamp: results[0]!.Timestamps![i]!,
          cpuUtilization: results[0]?.Values?.[i] ?? 0,
          memoryUtilization: 0, // AWS doesn't expose memory via CloudWatch by default
          networkInBytes: Number(results[1]?.Values?.[i] ?? 0),
          networkOutBytes: Number(results[2]?.Values?.[i] ?? 0),
        });
      }

      return metrics;
    } catch {
      return [];
    }
  }

  async estimateCost(resourceId: string, _region: string): Promise<number> {
    // Simplified cost estimation based on instance type
    // In production, use AWS Cost Explorer API or Pricing API
    return 50; // Placeholder
  }

  async stopInstance(resourceId: string, region: string): Promise<void> {
    const client = this.getClient(region);
    await client.send(
      new StopInstancesCommand({ InstanceIds: [resourceId] }),
    );
  }

  async terminateInstance(resourceId: string, region: string): Promise<void> {
    const client = this.getClient(region);
    await client.send(
      new TerminateInstancesCommand({ InstanceIds: [resourceId] }),
    );
  }

  async resizeInstance(_resourceId: string, _region: string, _targetType: string): Promise<void> {
    // Resize: stop -> modify instance type -> start
    // Implementation requires instance type mapping
    throw new Error('AWS resize not yet implemented - use stop + modifyInstanceType');
  }

  async deleteResource(_resourceId: string, _region: string): Promise<void> {
    // Generic delete - dispatches to specific method based on resource type
    throw new Error('Use specific delete methods (terminateInstance, deleteVolume, etc.)');
  }

  async pauseSchedule(_resourceId: string, _region: string): Promise<void> {
    // Implement via AWS Instance Scheduler or Lambda
    throw new Error('AWS pause schedule not yet implemented');
  }

  // ─── Mapping Functions ─────────────────────────────────────

  private mapInstanceToResource(instance: Instance, region: string): DiscoveredResource {
    const tags = this.parseTags(instance.Tags);
    return {
      externalId: instance.InstanceId ?? '',
      name: tags.Name ?? instance.InstanceType ?? 'unknown',
      provider: 'AWS',
      resourceType: this.classifyAWSInstanceType(instance.InstanceType),
      service: 'ec2',
      region,
      accountId: '',
      environment: this.inferEnvironment(tags),
      status: this.mapInstanceState(instance.State?.Name),
      tags,
      metadata: {
        instanceType: instance.InstanceType,
        architecture: instance.Architecture,
        platform: instance.Platform,
        rootDeviceType: instance.RootDeviceType,
        hypervisor: instance.Hypervisor,
        vpcId: instance.VpcId,
        subnetId: instance.SubnetId,
        launchTime: instance.LaunchTime,
      },
    };
  }

  private mapVolumeToResource(volume: Volume, region: string): DiscoveredResource {
    const tags = this.parseTags(volume.Tags);
    return {
      externalId: volume.VolumeId ?? '',
      name: tags.Name ?? `vol-${volume.VolumeId?.slice(-6)}`,
      provider: 'AWS',
      resourceType: 'STORAGE_BLOCK',
      service: 'ebs',
      region,
      accountId: '',
      environment: this.inferEnvironment(tags),
      status: volume.State === 'available' ? 'STOPPED' : 'RUNNING',
      storageBytes: (volume.Size ?? 0) * 1024 * 1024 * 1024,
      tags,
      metadata: {
        volumeType: volume.VolumeType,
        size: volume.Size,
        iops: volume.Iops,
        throughput: volume.Throughput,
        attachTime: volume.Attachments?.[0]?.AttachTime,
        instanceId: volume.Attachments?.[0]?.InstanceId,
      },
    };
  }

  private mapAddressToResource(addr: { AllocationId?: string; PublicIp?: string; InstanceId?: string; Tags?: Array<{ Key?: string; Value?: string }> }, region: string): DiscoveredResource {
    return {
      externalId: addr.AllocationId ?? '',
      name: addr.PublicIp ?? 'unattached-eip',
      provider: 'AWS',
      resourceType: 'NETWORK_DNS',
      service: 'ec2',
      region,
      accountId: '',
      environment: 'UNKNOWN',
      status: addr.InstanceId ? 'RUNNING' : 'STOPPED',
      tags: this.parseTags(addr.Tags),
      metadata: {
        publicIp: addr.PublicIp,
        associatedInstanceId: addr.InstanceId,
      },
    };
  }

  private classifyAWSInstanceType(instanceType?: string): ResourceType {
    if (!instanceType) return 'COMPUTE_INSTANCE';
    if (instanceType.startsWith('g') || instanceType.startsWith('p')) return 'COMPUTE_INSTANCE';
    if (instanceType.startsWith('r') || instanceType.startsWith('x')) return 'COMPUTE_INSTANCE';
    return 'COMPUTE_INSTANCE';
  }

  private inferEnvironment(tags: Record<string, string>): Environment {
    const envTag = (tags.Environment ?? tags.env ?? tags.Stage ?? '').toLowerCase();
    if (['production', 'prod'].includes(envTag)) return 'PRODUCTION';
    if (['staging', 'stage', 'stg'].includes(envTag)) return 'STAGING';
    if (['development', 'dev'].includes(envTag)) return 'DEVELOPMENT';
    if (['sandbox', 'sbx'].includes(envTag)) return 'SANDBOX';
    // Infer from name
    const name = (tags.Name ?? '').toLowerCase();
    if (name.includes('prod')) return 'PRODUCTION';
    if (name.includes('staging') || name.includes('stage')) return 'STAGING';
    if (name.includes('dev')) return 'DEVELOPMENT';
    return 'UNKNOWN';
  }

  private mapInstanceState(state?: string): 'RUNNING' | 'STOPPED' | 'TERMINATED' | 'UNKNOWN' {
    switch (state) {
      case 'running': return 'RUNNING';
      case 'stopped':
      case 'stopping':
      case 'shutting-down': return 'STOPPED';
      case 'terminated': return 'TERMINATED';
      default: return 'UNKNOWN';
    }
  }

  private parseTags(tags?: Array<{ Key?: string; Value?: string }>): Record<string, string> {
    const result: Record<string, string> = {};
    for (const tag of tags ?? []) {
      if (tag.Key) result[tag.Key] = tag.Value ?? '';
    }
    return result;
  }
}
