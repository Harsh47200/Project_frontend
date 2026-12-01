package com.mamtaengineering.backend.util;

public final class InputSanitizer {

    private InputSanitizer() {}

    public static String clean(String raw) {
        if (raw == null) return null;
        // Strip control characters except newline/tab, strip HTML tags, trim whitespace
        String withoutControl = raw.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");
        String withoutTags = withoutControl.replaceAll("<[^>]*>", "");
        return withoutTags.trim();
    }

    public static String cleanOrNull(String raw) {
        String cleaned = clean(raw);
        return (cleaned == null || cleaned.isEmpty()) ? null : cleaned;
    }
}

