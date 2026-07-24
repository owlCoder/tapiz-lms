
# TimetableSubmitChangeRequest201Response

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **entryId** | **kotlin.Int** |  |  |
| **requestedByUserId** | **kotlin.Int** |  |  |
| **requestedByRole** | **kotlin.String** |  |  |
| **changeType** | [**inline**](#ChangeType) |  |  |
| **proposedInstructorId** | **kotlin.Int** |  |  |
| **proposedRoomId** | **kotlin.Int** |  |  |
| **proposedDayOfWeek** | **kotlin.Int** |  |  |
| **proposedStartTime** | **kotlin.String** |  |  |
| **proposedEndTime** | **kotlin.String** |  |  |
| **reason** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **decidedByUserId** | **kotlin.Int** |  |  |
| **decidedAt** | **kotlin.String** |  |  |
| **decisionNote** | **kotlin.String** |  |  |
| **createdAt** | **kotlin.String** |  |  |


<a id="ChangeType"></a>
## Enum: changeType
| Name | Value |
| ---- | ----- |
| changeType | swap_instructor, change_room, change_time, cancel_entry, other |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | pending, approved, rejected |



