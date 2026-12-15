package com.cozu.servlet;

import java.io.IOException;
import java.sql.SQLException;

import com.cozu.UserDAO;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/auth-status")
public class AuthStatusServlet extends HttpServlet {
    private final UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        var session = request.getSession(false);
        Object account = session == null ? null : session.getAttribute("user");
        boolean authenticated = account instanceof String;
        boolean administrator = false;
        boolean mustChangePassword = false;
        String fullName = null;
        if (authenticated) {
            try {
                administrator = userDAO.isAdministrator((String) account);
                mustChangePassword = userDAO.mustChangePassword((String) account);
                fullName = userDAO.findFullName((String) account);
                session.setAttribute("role", administrator ? "admin" : "user");
                session.setAttribute("mustChangePassword", mustChangePassword);
            } catch (SQLException e) {
                getServletContext().log("Could not refresh account permissions.", e);
            }
        }
        String status = !authenticated ? "anonymous"
                : mustChangePassword ? "password-change-required"
                : administrator ? "administrator" : "authenticated";
        response.setContentType("application/json; charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write("{\"status\":\"" + status + "\",\"fullName\":"
                + (fullName == null ? "null" : quote(fullName)) + "}");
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
