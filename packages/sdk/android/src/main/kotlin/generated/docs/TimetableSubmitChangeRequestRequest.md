
# TimetableSubmitChangeRequestRequest

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **entryId** | **kotlin.Int** |  |  |
| **changeType** | [**inline**](#ChangeType) |  |  |
| **reason** | **kotlin.String** |  |  |
| **proposedInstructorId** | **kotlin.Int** |  |  [optional] |
| **proposedRoomId** | **kotlin.Int** |  |  [optional] |
| **proposedDayOfWeek** | **kotlin.Int** |  |  [optional] |
| **proposedStartTime** | **kotlin.String** |  |  [optional] |
| **proposedEndTime** | **kotlin.String** |  |  [optional] |


<a id="ChangeType"></a>
## Enum: changeType
| Name | Value |
| ---- | ----- |
| changeType | swap_instructor, change_room, change_time, cancel_entry, other |



