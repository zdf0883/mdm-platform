package com.company.mdm.domain

enum class Severity {
    LOW, MEDIUM, HIGH, CRITICAL;

    companion object {
        fun fromString(value: String?): Severity =
            values().firstOrNull { it.name.equals(value, ignoreCase = true) } ?: MEDIUM
    }
}

enum class MatchType {
    CONTAINS, EXACT, REGEX;

    companion object {
        fun fromString(value: String?): MatchType =
            values().firstOrNull { it.name.equals(value, ignoreCase = true) } ?: CONTAINS
    }
}

enum class LogLevel {
    DEBUG, INFO, WARN, ERROR;

    companion object {
        fun fromString(value: String?): LogLevel =
            values().firstOrNull { it.name.equals(value, ignoreCase = true) } ?: INFO
    }
}
