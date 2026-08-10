# SisConnectorCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**facultyId** | **number** |  | [optional] [default to undefined]
**name** | **string** |  | [default to undefined]
**provider** | **string** |  | [default to undefined]
**baseUrl** | **string** |  | [optional] [default to undefined]
**endpointPath** | **string** |  | [default to '/students']
**fieldMapping** | **{ [key: string]: string; }** |  | [default to undefined]
**schedule** | **string** |  | [optional] [default to undefined]
**credentials** | **{ [key: string]: string; }** |  | [optional] [default to undefined]

## Example

```typescript
import { SisConnectorCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: SisConnectorCreateRequest = {
    facultyId,
    name,
    provider,
    baseUrl,
    endpointPath,
    fieldMapping,
    schedule,
    credentials,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
