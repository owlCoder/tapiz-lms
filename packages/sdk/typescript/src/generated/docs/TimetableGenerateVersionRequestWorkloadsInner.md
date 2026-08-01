# TimetableGenerateVersionRequestWorkloadsInner


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**subjectId** | **number** |  | [default to undefined]
**studentCount** | **number** |  | [default to undefined]
**instructorIds** | **Array&lt;number&gt;** |  | [default to undefined]
**studentGroupId** | **number** |  | [optional] [default to undefined]
**exerciseGroupIds** | **Array&lt;number&gt;** |  | [optional] [default to undefined]
**groupSizes** | [**TimetableGenerateVersionRequestWorkloadsInnerGroupSizes**](TimetableGenerateVersionRequestWorkloadsInnerGroupSizes.md) |  | [optional] [default to undefined]
**auditoryGroupsPerSession** | **number** |  | [optional] [default to undefined]
**preferredRoomIds** | **Array&lt;number&gt;** |  | [optional] [default to undefined]

## Example

```typescript
import { TimetableGenerateVersionRequestWorkloadsInner } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableGenerateVersionRequestWorkloadsInner = {
    subjectId,
    studentCount,
    instructorIds,
    studentGroupId,
    exerciseGroupIds,
    groupSizes,
    auditoryGroupsPerSession,
    preferredRoomIds,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
