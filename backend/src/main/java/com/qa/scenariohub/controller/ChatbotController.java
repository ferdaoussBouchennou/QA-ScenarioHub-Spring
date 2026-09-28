package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.ChatbotRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.GeminiAIService;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chatbot")
@RequiredArgsConstructor
public class ChatbotController {

    private final GeminiAIService geminiAIService;
    private final UserService userService;

    @PostMapping("/ask")
    public ResponseEntity<ApiResponse<Map<String, Object>>> askChatbot(
            @Valid @RequestBody ChatbotRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        // Transmet le projectId optionnel pour enrichir le contexte (Solution 2)
        Map<String, Object> chatbotResult = geminiAIService.generateResponse(
                user, request.getQuestion(), request.getContext(), request.getProjectId());
        
        boolean success = (boolean) chatbotResult.getOrDefault("success", false);
        if (success) {
            return ResponseEntity.ok(new ApiResponse<>(true, "Réponse générée !", chatbotResult));
        } else {
            String error = (String) chatbotResult.getOrDefault("error", "Une erreur technique est survenue.");
            return ResponseEntity.badRequest().body(new ApiResponse<>(false, error));
        }
    }

    @GetMapping("/suggestions")
    public ResponseEntity<ApiResponse<List<String>>> getSuggestions(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<String> suggestions = geminiAIService.getSuggestions(user.getRole());
        return ResponseEntity.ok(new ApiResponse<>(true, "Suggestions récupérées !", suggestions));
    }
}
