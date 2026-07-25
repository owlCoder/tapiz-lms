
# TimetableMyTimetable200ResponseInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **versionId** | **kotlin.Int** |  |  |
| **subjectId** | **kotlin.Int** |  |  |
| **roomId** | **kotlin.Int** |  |  |
| **dayOfWeek** | **kotlin.Int** |  |  |
| **startTime** | **kotlin.String** |  |  |
| **endTime** | **kotlin.String** |  |  |
| **sessionType** | [**inline**](#SessionType) |  |  |
| **groupLabel** | **kotlin.String** |  |  |
| **parityWeek** | [**inline**](#ParityWeek) |  |  |
| **note** | **kotlin.String** |  |  |
| **instructorIds** | **kotlin.collections.List&lt;kotlin.Int&gt;** |  |  |
| **isLocked** | **kotlin.Boolean** |  |  |
| **lockedByUserId** | **kotlin.Int** |  |  |
| **lockedAt** | **kotlin.String** |  |  |
| **occurrenceKey** | **kotlin.String** |  |  |
| **studentGroupId** | **kotlin.Int** |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **updatedAt** | **kotlin.String** |  |  |
| **subjectName** | **kotlin.String** |  |  |
| **roomName** | **kotlin.String** |  |  |
| **instructorNames** | **kotlin.collections.List&lt;kotlin.String&gt;** |  |  |


<a id="SessionType"></a>
## Enum: sessionType
| Name | Value |
| ---- | ----- |
| sessionType | lecture, exercise_computer, exercise_auditory, other |


<a id="ParityWeek"></a>
## Enum: parityWeek
| Name | Value |
| ---- | ----- |
| parityWeek | all, odd, even |



