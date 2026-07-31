# TimetableGenerateVersion200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**status** | **string** |  | [default to undefined]
**version** | [**TimetableListVersions200ResponseInner**](TimetableListVersions200ResponseInner.md) |  | [default to undefined]
**unappliedLockCount** | **number** |  | [default to undefined]
**unscheduled** | [**Array&lt;TimetableGenerateVersion200ResponseOneOfUnscheduledInner&gt;**](TimetableGenerateVersion200ResponseOneOfUnscheduledInner.md) |  | [default to undefined]
**diagnostics** | [**Array&lt;TimetableGenerateVersion200ResponseOneOf1DiagnosticsInner&gt;**](TimetableGenerateVersion200ResponseOneOf1DiagnosticsInner.md) |  | [default to undefined]

## Example

```typescript
import { TimetableGenerateVersion200Response } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableGenerateVersion200Response = {
    status,
    version,
    unappliedLockCount,
    unscheduled,
    diagnostics,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
