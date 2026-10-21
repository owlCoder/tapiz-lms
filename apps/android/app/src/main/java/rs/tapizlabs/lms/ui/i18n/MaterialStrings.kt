package rs.tapizlabs.lms.ui.i18n

data class MaterialStrings(val fileCount: (Int) -> String, val create: String, val title: String, val description: String, val folder: String, val upload: String, val uploadHint: String)
val SrMaterials = MaterialStrings({ "Broj fajlova: $it" }, "Novi materijal", "Naslov", "Opis", "Fascikla", "Dodaj fajl", "Izaberi fajl do 4 MB.")
val EnMaterials = MaterialStrings({ "Files: $it" }, "New material", "Title", "Description", "Folder", "Add file", "Choose a file up to 4 MB.")
