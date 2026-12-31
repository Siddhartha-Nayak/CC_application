package com.squad.creditcard.common;

public enum DocumentType {
    PASSPORT("[A-Z][0-9]{7}"),
    PAN("[A-Z]{5}[0-9]{4}[A-Z]");

    private final String pattern;

    DocumentType(String pattern) {
        this.pattern = pattern;
    }

    public boolean matches(String documentNumber) {
        return documentNumber != null && documentNumber.matches(pattern);
    }
}
