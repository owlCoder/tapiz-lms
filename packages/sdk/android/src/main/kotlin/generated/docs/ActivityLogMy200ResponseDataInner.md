
# ActivityLogMy200ResponseDataInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **assistantId** | **kotlin.Int** |  |  |
| **facultyId** | **kotlin.Int** |  |  |
| **subjectId** | **kotlin.Int** |  |  |
| **entity** | [**inline**](#Entity) |  |  |
| **action** | [**inline**](#Action) |  |  |
| **entityId** | **kotlin.Int** |  |  |
| **entityTitle** | **kotlin.String** |  |  |
| **createdAt** | **kotlin.String** |  |  |


<a id="Entity"></a>
## Enum: entity
| Name | Value |
| ---- | ----- |
| entity | post, material, quiz, form, session, scoresheet, practical |


<a id="Action"></a>
## Enum: action
| Name | Value |
| ---- | ----- |
| action | created, updated, deleted, published, unpublished, locked, graded, submitted |



