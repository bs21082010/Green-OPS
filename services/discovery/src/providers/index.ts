import type {
  CloudDiscoveryProvider,
  DiscoveredResource,
  ResourceMetrics,
} from '@greenops/shared';
import { AWSDiscoveryProvider } from './aws.js';
import { AzureDiscoveryProvider } from './azure.js';
import { GCPDiscoveryProvider } from './gcp.js';

export function createDiscoveryProvider(provider: string): CloudDiscoveryProvider {
  switch (provider.toUpperCase()) {
    case 'AWS':
      return new AWSDiscoveryProvider();
    case 'AZURE':
      return new AzureDiscoveryProvider();
    case 'GCP':
      return new GCPDiscoveryProvider();
    default:
      throw new Error(`Unsupported cloud provider: ${provider}`);
  }
}

export type { CloudDiscoveryProvider, DiscoveredResource, ResourceMetrics };
export { AWSDiscoveryProvider } from './aws.js';
export { AzureDiscoveryProvider } from './azure.js';
export { GCPDiscoveryProvider } from './gcp.js';
