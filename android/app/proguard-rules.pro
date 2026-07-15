# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /Users/facai/Library/Android/sdk/tools/proguard/proguard-android.txt
-keepattributes Signature
-keepattributes *Annotation*

# Gson / model classes
-keep class com.company.mdm.data.remote.dto.** { *; }
