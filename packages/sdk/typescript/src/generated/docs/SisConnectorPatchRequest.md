# SisConnectorPatchRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**name** | **string** |  | [optional] [default to undefined]
**provider** | **string** |  | [optional] [default to undefined]
**baseUrl** | **string** |  | [optional] [default to undefined]
**endpointPath** | **string** |  | [optional] [default to '/students']
**fieldMapping** | **{ [key: string]: string; }** |  | [optional] [default to undefined]
**schedule** | **string** |  | [optional] [default to undefined]
**credentials** | **{ [key: string]: string; }** |  | [optional] [default to undefined]
**isActive** | **boolean** |  | [optional] [default to undefined]

## Example

```typescript
import { SisConnectorPatchRequest } from '@tapizlabs/sdk-generated-ts';

const instance: SisConnectorPatchRequest = {
    name,
    provider,
    baseUrl,
    endpointPath,
    fieldMapping,
    schedule,
    credentials,
    isActive,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
