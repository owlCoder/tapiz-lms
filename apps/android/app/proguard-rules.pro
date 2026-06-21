# kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class **$$serializer { *; }
-keepclasseswithmembers class * {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class rs.tapizlms.app.**$$serializer { *; }
-keepclassmembers class rs.tapizlms.app.** {
    *** Companion;
}
