
# TimetableGenerateVersionRequestRequirementsInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int** |  |  |
| **sessionType** | [**inline**](#SessionType) |  |  |
| **groupCount** | **kotlin.Int** |  |  |
| **instructorIds** | **kotlin.collections.List&lt;kotlin.Int&gt;** |  |  |
| **schoolHours** | **kotlin.Int** |  |  [optional] |
| **expectedStudents** | **kotlin.Int** |  |  [optional] |
| **studentGroupId** | **kotlin.Int** |  |  [optional] |
| **coSeatedGroupIds** | **kotlin.collections.List&lt;kotlin.Int&gt;** |  |  [optional] |
| **teachingInstructorIds** | **kotlin.collections.List&lt;kotlin.Int&gt;** |  |  [optional] |
| **preferredRoomIds** | **kotlin.collections.List&lt;kotlin.Int&gt;** |  |  [optional] |


<a id="SessionType"></a>
## Enum: sessionType
| Name | Value |
| ---- | ----- |
| sessionType | lecture, exercise_computer, exercise_auditory, other |



