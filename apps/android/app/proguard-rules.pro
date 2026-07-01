# kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class **$$serializer { *; }
-keepclasseswithmembers class * {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class rs.tapizlabs.lms.**$$serializer { *; }
-keepclassmembers class rs.tapizlabs.lms.** {
    *** Companion;
}
