
# AgendaMy200ResponseItemsInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **kind** | [**inline**](#Kind) |  |  |
| **title** | **kotlin.String** |  |  |
| **subjectId** | **kotlin.Int** |  |  |
| **subjectName** | **kotlin.String** |  |  |
| **startsAt** | **kotlin.String** |  |  |
| **endsAt** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **location** | **kotlin.String** |  |  |
| **target** | [**AgendaMy200ResponseItemsInnerTarget**](AgendaMy200ResponseItemsInnerTarget.md) |  |  |


<a id="Kind"></a>
## Enum: kind
| Name | Value |
| ---- | ----- |
| kind | lecture, quiz, practical, form, exam, office_hours |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | upcoming, open, closed, completed, registered, submitted, responded |
