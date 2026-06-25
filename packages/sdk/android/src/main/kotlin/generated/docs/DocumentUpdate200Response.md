
# DocumentUpdate200Response

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **title** | **kotlin.String** |  |  |
| **subjectId** | **kotlin.Int** |  |  |
| **folderId** | **kotlin.Int** |  |  |
| **ownerAssistantId** | **kotlin.Int** |  |  |
| **content** | [**DocumentUpdate200ResponseContent**](DocumentUpdate200ResponseContent.md) |  |  |
| **headerConfig** | [**DocumentUpdate200ResponseHeaderConfig**](DocumentUpdate200ResponseHeaderConfig.md) |  |  |
| **footerConfig** | [**DocumentUpdate200ResponseFooterConfig**](DocumentUpdate200ResponseFooterConfig.md) |  |  |
| **pageConfig** | [**DocumentUpdateRequestPageConfig**](DocumentUpdateRequestPageConfig.md) |  |  |
| **sortOrder** | **kotlin.Int** |  |  |
| **permission** | [**inline**](#Permission) |  |  |
| **editingByAssistantId** | **kotlin.Int** |  |  |
| **editingExpiresAt** | **kotlin.String** |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **updatedAt** | **kotlin.String** |  |  |


<a id="Permission"></a>
## Enum: permission
| Name | Value |
| ---- | ----- |
| permission | owner, edit, view |



