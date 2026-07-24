# Consumer ProGuard rules for the generated Tapiz SDK (`:sdk-android`).
#
# Shipped with the library, so any consuming app (apps/android) automatically applies
# them when minifying — no per-app duplication, and a new consumer can't forget them.
#
# These mirror the rules openapi-generator emits into
# `src/main/kotlin/generated/proguard-rules.pro`, which is NOT wired into any build:
# that path is generated output consumed by the generator's own (discarded) Gradle
# scaffolding. This file is hand-maintained and lives outside the generated tree, so a
# regen can neither clobber it nor prune it as stale.
#
# Without these, R8 strips the synthetic `$$serializer`/`Companion` members that
# kotlinx.serialization looks up reflectively, and every generated-model request or
# response fails at runtime (SerializationException) in release builds only.

-keepattributes *Annotation*, InnerClasses

# kotlinx.serialization runtime
-dontnote kotlinx.serialization.**
-keepclassmembers class kotlinx.serialization.json.** { *** Companion; }
-keepclasseswithmembers class kotlinx.serialization.json.** { kotlinx.serialization.KSerializer serializer(...); }

# Generated SDK models
-keep,includedescriptorclasses class rs.tapizlms.sdk.generated.models.**$$serializer { *; }
-keepclassmembers class rs.tapizlms.sdk.generated.models.** { *** Companion; }
-keepclasseswithmembers class rs.tapizlms.sdk.generated.models.** { kotlinx.serialization.KSerializer serializer(...); }

# Retrofit interfaces are invoked via reflective proxies; their generic signatures and
# annotations must survive minification or return types erase to raw `Call`.
-keep,allowobfuscation interface rs.tapizlms.sdk.generated.apis.*
-keepattributes Signature, RuntimeVisibleAnnotations, AnnotationDefault
