# DataQualityRemediationCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**scope** | [**DataQualityRunStartRequest**](DataQualityRunStartRequest.md) |  | [default to undefined]
**exceptionIds** | **Array&lt;number&gt;** |  | [default to undefined]
**actionCode** | **string** |  | [default to undefined]
**idempotencyKey** | **string** |  | [default to undefined]

## Example

```typescript
import { DataQualityRemediationCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: DataQualityRemediationCreateRequest = {
    scope,
    exceptionIds,
    actionCode,
    idempotencyKey,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
