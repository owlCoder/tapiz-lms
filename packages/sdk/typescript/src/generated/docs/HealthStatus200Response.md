# HealthStatus200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**history** | [**Array&lt;HealthStatus200ResponseHistoryInner&gt;**](HealthStatus200ResponseHistoryInner.md) |  | [optional] [default to undefined]
**overall** | **string** |  | [default to undefined]
**checkedAt** | **string** |  | [default to undefined]
**staleAfterSeconds** | **number** |  | [default to undefined]
**components** | [**HealthStatus200ResponseComponents**](HealthStatus200ResponseComponents.md) |  | [default to undefined]

## Example

```typescript
import { HealthStatus200Response } from '@tapizlabs/sdk-generated-ts';

const instance: HealthStatus200Response = {
    history,
    overall,
    checkedAt,
    staleAfterSeconds,
    components,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
