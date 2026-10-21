# DocumentUpdateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**title** | **string** |  | [optional] [default to undefined]
**content** | [**DocumentCreateRequestContent**](DocumentCreateRequestContent.md) |  | [optional] [default to undefined]
**headerConfig** | [**DocumentUpdateRequestHeaderConfig**](DocumentUpdateRequestHeaderConfig.md) |  | [optional] [default to undefined]
**footerConfig** | [**DocumentUpdateRequestFooterConfig**](DocumentUpdateRequestFooterConfig.md) |  | [optional] [default to undefined]
**pageConfig** | [**DocumentTemplateGet200ResponsePageConfig**](DocumentTemplateGet200ResponsePageConfig.md) |  | [optional] [default to undefined]
**editingSessionId** | **string** |  | [optional] [default to undefined]
**baseContentVersion** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { DocumentUpdateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: DocumentUpdateRequest = {
    title,
    content,
    headerConfig,
    footerConfig,
    pageConfig,
    editingSessionId,
    baseContentVersion,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
