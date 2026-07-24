
# TimetableCreateEntryRequest

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int** |  |  |
| **dayOfWeek** | **kotlin.Int** |  |  |
| **startTime** | **kotlin.String** |  |  |
| **endTime** | **kotlin.String** |  |  |
| **sessionType** | [**inline**](#SessionType) |  |  |
| **groupLabel** | **kotlin.String** |  |  |
| **parityWeek** | [**inline**](#ParityWeek) |  |  |
| **note** | **kotlin.String** |  |  |
| **instructorIds** | **kotlin.collections.List&lt;kotlin.Int&gt;** |  |  |
| **roomId** | **kotlin.Int** |  |  [optional] |
| **studentGroupId** | **kotlin.Int** |  |  [optional] |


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



