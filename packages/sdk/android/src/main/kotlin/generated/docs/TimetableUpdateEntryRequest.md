
# TimetableUpdateEntryRequest

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int** |  |  [optional] |
| **roomId** | **kotlin.Int** |  |  [optional] |
| **dayOfWeek** | **kotlin.Int** |  |  [optional] |
| **startTime** | **kotlin.String** |  |  [optional] |
| **endTime** | **kotlin.String** |  |  [optional] |
| **sessionType** | [**inline**](#SessionType) |  |  [optional] |
| **groupLabel** | **kotlin.String** |  |  [optional] |
| **parityWeek** | [**inline**](#ParityWeek) |  |  [optional] |
| **note** | **kotlin.String** |  |  [optional] |
| **instructorIds** | **kotlin.collections.List&lt;kotlin.Int&gt;** |  |  [optional] |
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



