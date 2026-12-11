package com.skillswap.api;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class ApiController {

    private final JdbcTemplate db;
    private final BCryptPasswordEncoder enc = new BCryptPasswordEncoder();

    public ApiController(JdbcTemplate db) {
        this.db = db;
    }

    private String req(Map<String, String> b, String k) {
        String v = b.get(k);
        if (v == null || v.trim().isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, k + " is required.");
        return v.trim();
    }

    private Map<String, Object> user(String h) {
        if (h == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in.");

        String t = h.replaceFirst("(?i)^Bearer ", "");

        List<Map<String, Object>> r = db.queryForList(
            "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires_at>NOW()",
            t
        );

        if (r.isEmpty())
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired.");

        return r.get(0);
    }

    private void admin(Map<String, Object> u) {
        if (!"ADMIN".equals(u.get("role")))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator access required.");
    }

    private Map<String, Object> issue(String email) {
        Map<String, Object> u = db.queryForMap(
            "SELECT id,name,email,role FROM users WHERE email=?", email
        );

        String token = UUID.randomUUID().toString();

        db.update(
            "INSERT INTO sessions VALUES(?,?,?)",
            token,
            u.get("id"),
            Timestamp.from(Instant.now().plusSeconds(604800))
        );

        return Map.of(
            "token", token,
            "user", Map.of(
                "id", u.get("id"),
                "name", u.get("name"),
                "email", u.get("email"),
                "role", ((String) u.get("role")).toLowerCase()
            )
        );
    }

    @PostMapping("/auth/register")
    public Map<String, Object> register(@RequestBody Map<String, String> b) {
        String n = req(b, "name");
        String e = req(b, "email").toLowerCase();
        String p = req(b, "password");

        if (p.length() < 6)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must contain at least 6 characters.");

        if (db.queryForObject("SELECT COUNT(*) FROM users WHERE email=?", Integer.class, e) > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists.");

        db.update(
            "INSERT INTO users(name,email,password_hash) VALUES(?,?,?)",
            n, e, enc.encode(p)
        );

        return issue(e);
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Map<String, String> b) {
        String e = req(b, "email").toLowerCase();
        String p = req(b, "password");

        List<Map<String, Object>> r =
            db.queryForList("SELECT * FROM users WHERE email=?", e);

        if (r.isEmpty() || !enc.matches(p, (String) r.get(0).get("password_hash")))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Incorrect email or password.");

        return issue(e);
    }

    @PostMapping("/auth/logout")
    public Map<String, String> logout(
        @RequestHeader(value = "Authorization", required = false) String h
    ) {
        if (h != null)
            db.update("DELETE FROM sessions WHERE token=?", h.replaceFirst("(?i)^Bearer ", ""));

        return Map.of("message", "Logged out");
    }

    @GetMapping("/me")
    public Map<String, Object> me(@RequestHeader("Authorization") String h) {
        Map<String, Object> u = user(h);

        return Map.of(
            "id", u.get("id"),
            "name", u.get("name"),
            "email", u.get("email"),
            "role", ((String) u.get("role")).toLowerCase()
        );
    }

    @GetMapping("/skills")
    public List<Map<String, Object>> skills() {
        return db.queryForList(
            "SELECT id,title,category,teacher,level,image,description FROM skills ORDER BY created_at DESC"
        );
    }

    @PostMapping("/skills")
    public Map<String, Object> addSkill(
        @RequestHeader("Authorization") String h,
        @RequestBody Map<String, String> b
    ) {
        Map<String, Object> u = user(h);

        db.update(
            "INSERT INTO skills(title,category,teacher,user_id,level,image,description) VALUES(?,?,?,?,?,?,?)",
            req(b, "title"),
            req(b, "category"),
            u.get("name"),
            u.get("id"),
            "All Levels",
            "https://images.unsplash.com/photo-1516321318423-f06f85e504b3",
            "A new skill shared by our community."
        );

        return db.queryForMap(
            "SELECT id,title,category,teacher,level,image,description FROM skills WHERE id=LAST_INSERT_ID()"
        );
    }

    @DeleteMapping("/skills/{id}")
    public Map<String, String> deleteSkill(
        @RequestHeader("Authorization") String h,
        @PathVariable long id
    ) {
        admin(user(h));
        db.update("DELETE FROM skills WHERE id=?", id);
        return Map.of("message", "Skill removed");
    }

    @PostMapping("/requests")
    public Map<String, Object> request(
        @RequestHeader("Authorization") String h,
        @RequestBody Map<String, Object> b
    ) {
        Map<String, Object> u = user(h);
        long id = Long.parseLong(b.get("skillId").toString());

        Map<String, Object> s;

        try {
            s = db.queryForMap("SELECT * FROM skills WHERE id=?", id);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Skill not found.");
        }

        if (Objects.equals(s.get("user_id"), u.get("id")))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot request your own skill.");

        if (db.queryForObject(
            "SELECT COUNT(*) FROM swap_requests WHERE skill_id=? AND requester_id=?",
            Integer.class, id, u.get("id")
        ) > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already requested.");

        db.update(
            "INSERT INTO swap_requests(skill_id,requester_id,skill_title,requester_name,requester_email,teacher) VALUES(?,?,?,?,?,?)",
            id, u.get("id"), s.get("title"), u.get("name"), u.get("email"), s.get("teacher")
        );

        return db.queryForMap("SELECT * FROM swap_requests WHERE id=LAST_INSERT_ID()");
    }

    @GetMapping("/requests")
    public List<Map<String, Object>> requests(@RequestHeader("Authorization") String h) {
        Map<String, Object> u = user(h);

        if ("ADMIN".equals(u.get("role")))
            return db.queryForList("SELECT * FROM swap_requests ORDER BY created_at DESC");

        return db.queryForList(
            "SELECT * FROM swap_requests WHERE requester_id=? ORDER BY created_at DESC",
            u.get("id")
        );
    }

    @PatchMapping("/requests/{id}")
    public Map<String, String> update(
        @RequestHeader("Authorization") String h,
        @PathVariable long id,
        @RequestBody Map<String, String> b
    ) {
        admin(user(h));

        String s = req(b, "status");

        if (!List.of("Pending", "Accepted", "Rejected").contains(s))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status.");

        db.update("UPDATE swap_requests SET status=? WHERE id=?", s, id);

        return Map.of("message", "Request updated");
    }

    // FIXED SAVED SKILLS METHOD
    @GetMapping("/saved")
    public List<Long> saved(@RequestHeader("Authorization") String h) {
        Map<String, Object> u = user(h);

        return db.query(
            "SELECT skill_id FROM saved_skills WHERE user_id=?",
            (r, n) -> r.getLong("skill_id"),
            u.get("id")
        );
    }

    @PostMapping("/saved/{id}")
    public Map<String, String> save(
        @RequestHeader("Authorization") String h,
        @PathVariable long id
    ) {
        Map<String, Object> u = user(h);

        if (db.queryForObject(
            "SELECT COUNT(*) FROM saved_skills WHERE user_id=? AND skill_id=?",
            Integer.class, u.get("id"), id
        ) > 0) {
            db.update("DELETE FROM saved_skills WHERE user_id=? AND skill_id=?", u.get("id"), id);
        } else {
            db.update("INSERT INTO saved_skills(user_id,skill_id) VALUES(?,?)", u.get("id"), id);
        }

        return Map.of("message", "Saved skills updated");
    }

    @GetMapping("/admin/users")
    public List<Map<String, Object>> users(@RequestHeader("Authorization") String h) {
        admin(user(h));

        return db.queryForList(
            "SELECT id,name,email,role,created_at FROM users WHERE role='USER' ORDER BY created_at DESC"
        );
    }
}

@Configuration
class SeedData {

    @Bean
    CommandLineRunner seed(JdbcTemplate db) {
        return args -> {

            if (db.queryForObject("SELECT COUNT(*) FROM users", Integer.class) == 0) {
                db.update(
                    "INSERT INTO users(name,email,password_hash,role) VALUES('Administrator','admin@skillswap.com',?,'ADMIN')",
                    new BCryptPasswordEncoder().encode("Admin@123")
                );
            }

            if (db.queryForObject("SELECT COUNT(*) FROM skills", Integer.class) == 0) {

                String[][] a = {
                    {"Guitar Lessons","Music","Alex Morgan","Beginner Friendly","https://images.unsplash.com/photo-1510915361894-db8b60106cb1","Learn guitar."},
                    {"Web Development","Technology","Sarah Chen","Intermediate","https://images.unsplash.com/photo-1498050108023-c5249f4df085","Learn website development."},
                    {"Photography","Creative","Daniel Wilson","All Levels","https://images.unsplash.com/photo-1452587925148-ce544e77e70d","Learn photography."},
                    {"Cooking Skills","Lifestyle","Emily Davis","Beginner Friendly","https://images.unsplash.com/photo-1556911220-e15b29be8c8f","Learn cooking."},
                    {"UI/UX Design","Technology","Olivia Brown","Intermediate","https://images.unsplash.com/photo-1561070791-2526d30994b5","Learn UI UX."},
                    {"Yoga & Wellness","Lifestyle","Noah Miller","All Levels","https://images.unsplash.com/photo-1544367567-0f2fcb009e0b","Learn yoga."}
                };

                for (String[] x : a) {
                    db.update(
                        "INSERT INTO skills(title,category,teacher,level,image,description) VALUES(?,?,?,?,?,?)",
                        (Object[]) x
                    );
                }
            }
        };
    }
}