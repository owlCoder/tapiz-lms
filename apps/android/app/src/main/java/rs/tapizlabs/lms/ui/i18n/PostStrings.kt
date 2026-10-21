package rs.tapizlabs.lms.ui.i18n

data class PostStrings(
    val create: String, val title: String, val content: String, val publish: String,
    val unpublish: String, val draft: String, val published: String, val pin: String,
    val unpin: String, val open: String,
)
val SrPosts = PostStrings("Nova objava", "Naslov", "Sadržaj", "Objavi", "Vrati u nacrt", "Nacrt", "Objavljeno", "Zakači", "Otkači", "Pročitaj objavu")
val EnPosts = PostStrings("New post", "Title", "Content", "Publish", "Unpublish", "Draft", "Published", "Pin", "Unpin", "Read post")
