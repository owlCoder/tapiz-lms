
# NotificationList200ResponseDataInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **type** | [**inline**](#Type) |  |  |
| **category** | [**inline**](#Category) |  |  |
| **message** | **kotlin.String** |  |  |
| **isRead** | **kotlin.Boolean** |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **subject** | [**NotificationList200ResponseDataInnerSubject**](NotificationList200ResponseDataInnerSubject.md) |  |  [optional] |
| **assistantId** | **kotlin.Int** |  |  [optional] |
| **targetStudentId** | **kotlin.Int** |  |  [optional] |
| **target** | [**NotificationList200ResponseDataInnerTarget**](NotificationList200ResponseDataInnerTarget.md) |  |  [optional] |


<a id="Type"></a>
## Enum: type
| Name | Value |
| ---- | ----- |
| type | ABSENCE_WARNING, THRESHOLD_EXCEEDED, INFO |


<a id="Category"></a>
## Enum: category
| Name | Value |
| ---- | ----- |
| category | GENERAL, GRADES, ASSIGNMENTS, OFFICE_HOURS, EXAMS |



