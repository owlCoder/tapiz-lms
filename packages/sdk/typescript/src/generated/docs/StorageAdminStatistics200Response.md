# StorageAdminStatistics200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**totalFiles** | **number** |  | [default to undefined]
**totalBytes** | **number** |  | [default to undefined]
**totalObjects** | **number** |  | [default to undefined]
**totalObjectBytes** | **number** |  | [default to undefined]
**dedupRatio** | **number** |  | [default to undefined]
**trend** | [**Array&lt;StorageAdminStatistics200ResponseTrendInner&gt;**](StorageAdminStatistics200ResponseTrendInner.md) |  | [default to undefined]
**topScopes** | [**Array&lt;StorageAdminStatistics200ResponseTopScopesInner&gt;**](StorageAdminStatistics200ResponseTopScopesInner.md) |  | [default to undefined]

## Example

```typescript
import { StorageAdminStatistics200Response } from '@stative/sdk-generated-ts';

const instance: StorageAdminStatistics200Response = {
    totalFiles,
    totalBytes,
    totalObjects,
    totalObjectBytes,
    dedupRatio,
    trend,
    topScopes,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
