package com.cozu;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.regex.Pattern;

public class ResendMailer {
    private static final URI SEND_EMAIL_URI = URI.create("https://api.resend.com/emails");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@<>]+@[^\\s@<>]+\\.[^\\s@<>]+$");
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public void sendContactMessage(String recipient, String name, String companyName,
                                   String email, String contactNo, String mobileNo,
                                   String message) throws IOException {
        String body = "Name: " + name + "\r\n"
                + "Company: " + companyName + "\r\n"
                + "Email: " + email + "\r\n"
                + "Contact number: " + contactNo + "\r\n"
                + "Mobile number: " + mobileNo + "\r\n\r\n"
                + "Message:\r\n" + message;
        sendEmail(recipient, email, "COZU contact message", body);
    }

    public void sendAdminContactMessages(String recipient, String body) throws IOException {
        sendEmail(recipient, null, "COZU contact messages", body);
    }

    public void sendPasswordReset(String recipient, String temporaryPassword) throws IOException {
        String body = "A password reset was requested for your COZU account.\r\n\r\n"
                + "Your temporary password is: " + temporaryPassword + "\r\n\r\n"
                + "Sign in with this temporary password. You will be asked to choose a new password before continuing.\r\n"
                + "If you did not request this reset, contact the COZU administrator.";
        sendEmail(recipient, null, "COZU temporary password", body);
    }

    private void sendEmail(String recipient, String replyTo, String subject, String body) throws IOException {
        String apiKey = requiredEnv("COZU_RESEND_API_KEY");
        String from = requiredEnv("COZU_RESEND_FROM");
        validateEmail(recipient);
        if (replyTo != null) validateEmail(replyTo);

        StringBuilder payload = new StringBuilder("{\"from\":")
                .append(quote(from))
                .append(",\"to\":[")
                .append(quote(recipient))
                .append("],\"subject\":")
                .append(quote(subject))
                .append(",\"text\":")
                .append(quote(body));
        if (replyTo != null) payload.append(",\"reply_to\":").append(quote(replyTo));
        payload.append('}');

        HttpRequest request = HttpRequest.newBuilder(SEND_EMAIL_URI)
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload.toString(), StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> response;
        try {
            response = HTTP_CLIENT.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Interrupted while sending email through Resend.", e);
        }
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IOException("Resend API returned HTTP " + response.statusCode() + ": " + response.body());
        }
    }

    private String requiredEnv(String key) {
        String value = System.getenv(key);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Missing required environment variable: " + key);
        }
        return value.trim();
    }

    private void validateEmail(String email) {
        if (email == null || !EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalArgumentException("Invalid email address");
        }
    }

    private String quote(String value) {
        StringBuilder json = new StringBuilder("\"");
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"' -> json.append("\\\"");
                case '\\' -> json.append("\\\\");
                case '\b' -> json.append("\\b");
                case '\f' -> json.append("\\f");
                case '\n' -> json.append("\\n");
                case '\r' -> json.append("\\r");
                case '\t' -> json.append("\\t");
                default -> {
                    if (c < 0x20) json.append(String.format("\\u%04x", (int) c));
                    else json.append(c);
                }
            }
        }
        return json.append('"').toString();
    }
}
