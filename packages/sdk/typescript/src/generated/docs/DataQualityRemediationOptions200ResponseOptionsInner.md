# DataQualityRemediationOptions200ResponseOptionsInner


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**exception** | [**DataQualityExceptionList200ResponseDataInner**](DataQualityExceptionList200ResponseDataInner.md) |  | [default to undefined]
**actionCode** | **string** |  | [default to undefined]
**ruleVersion** | **string** |  | [default to undefined]
**reversible** | **boolean** |  | [default to undefined]
**before** | **{ [key: string]: any; }** |  | [default to undefined]
**after** | **{ [key: string]: any; }** |  | [default to undefined]
**preconditionHash** | **string** |  | [default to undefined]

## Example

```typescript
import { DataQualityRemediationOptions200ResponseOptionsInner } from '@tapizlabs/sdk-generated-ts';

const instance: DataQualityRemediationOptions200ResponseOptionsInner = {
    exception,
    actionCode,
    ruleVersion,
    reversible,
    before,
    after,
    preconditionHash,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
