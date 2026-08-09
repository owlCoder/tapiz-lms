# ApiContractVersionCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**slug** | **string** |  | [default to undefined]
**version** | **string** |  | [default to undefined]
**status** | **string** |  | [default to undefined]
**releaseAt** | **string** |  | [default to undefined]
**deprecationAt** | **string** |  | [optional] [default to undefined]
**sunsetAt** | **string** |  | [optional] [default to undefined]
**migrationUrl** | **string** |  | [optional] [default to undefined]
**notes** | **string** |  | [optional] [default to undefined]

## Example

```typescript
import { ApiContractVersionCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: ApiContractVersionCreateRequest = {
    slug,
    version,
    status,
    releaseAt,
    deprecationAt,
    sunsetAt,
    migrationUrl,
    notes,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
