package com.linky.api.streaming.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;

@Slf4j
@Service
public class StreamingService {

    private final Map<Integer, ConcurrentLinkedQueue<SseEmitter>> robotEmitters = new ConcurrentHashMap<>();
    //private final Map<Integer, ConcurrentLinkedQueue<SseEmitter>> locationEmitters = new ConcurrentHashMap<>();

    public SseEmitter addRobotEmitter(int robotId) {
        SseEmitter emitter = new SseEmitter(180*1000L);
        robotEmitters.computeIfAbsent(robotId, k -> new ConcurrentLinkedQueue<>()).add(emitter);
        setupEmitter(emitter, robotId, robotEmitters);

        try {
            emitter.send(SseEmitter.event().name("connect").data("connected"));
        } catch (Exception e) {
            log.warn("[addRobotEmitter Method]Emitter init send failed for robotId {}: {}", robotId, e.getMessage());
        }

        return emitter;
    }

//    public SseEmitter addLocationEmitter(int robotId) {
//        SseEmitter emitter = new SseEmitter(0L);
//        locationEmitters.computeIfAbsent(robotId, k -> new ConcurrentLinkedQueue<>()).add(emitter);
//        setupEmitter(emitter, robotId, locationEmitters);
//        return emitter;
//    }

    private void setupEmitter(SseEmitter emitter, int robotId, Map<Integer, ConcurrentLinkedQueue<SseEmitter>> map) {
        emitter.onCompletion(() -> removeEmitter(robotId, emitter, map));
        emitter.onTimeout(() -> removeEmitter(robotId, emitter, map));
        emitter.onError(e -> removeEmitter(robotId, emitter, map));
    }

    private void removeEmitter(int robotId, SseEmitter emitter, Map<Integer, ConcurrentLinkedQueue<SseEmitter>> map) {
        ConcurrentLinkedQueue<SseEmitter> queue = map.get(robotId);
        if (queue != null) {
            queue.remove(emitter);
        }
    }

    public void broadcastImage(int robotId, String image) {
        ConcurrentLinkedQueue<SseEmitter> queue = robotEmitters.get(robotId);
        if (queue == null) return;

        queue.removeIf(emitter -> {
            try {
                emitter.send(SseEmitter.event().name("robotStreamingImage").data(image));
                return false;
            } catch (Exception e) {
                log.warn("[broadcastImage Method]Emitter send failed for robotId {}: {}", robotId, e.getMessage());
                return true;
            }
        });
    }

    public void broadcastLocation(int robotId, double latitude, double longitude) {
        ConcurrentLinkedQueue<SseEmitter> queue = robotEmitters.get(robotId);

        if (queue == null) return;

        Map<String, Object> data = Map.of(
                "robotId", robotId,
                "latitude", latitude,
                "longitude", longitude,
                "timestamp", System.currentTimeMillis()
        );

        queue.removeIf(emitter -> {
            try {
                emitter.send(SseEmitter.event().name("robotLocation").data(data));
                log.info("[broadcastLocation Method]Emitter send for robotId {}: {}", robotId, emitter);
                return false;
            } catch (Exception e) {
                log.warn("[broadcastLocation Method]Emitter send failed for robotId {}: {}", robotId, e.getMessage());
                return true;
            }
        });
    }
}
