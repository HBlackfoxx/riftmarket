/**
 * WebSocket Hook
 *
 * Real-time updates for listings and offers.
 */

import { useEffect, useRef, useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

// Event types from the server
export type EventType =
  | "listing:created"
  | "listing:canceled"
  | "listing:sold"
  | "offer:created"
  | "offer:canceled"
  | "offer:accepted";

export interface WebSocketEvent<T = unknown> {
  type: EventType;
  timestamp: number;
  data: T;
}

export interface ListingEventData {
  id: string;
  chainId: number;
  collectionAddress: string;
  tokenId: string;
  seller: string;
  price: string;
}

export interface OfferEventData {
  id: string;
  chainId: number;
  collectionAddress: string;
  tokenId: string;
  maker: string;
  price: string;
}

interface UseWebSocketOptions {
  chainId?: number;
  onEvent?: (event: WebSocketEvent) => void;
  autoReconnect?: boolean;
  reconnectInterval?: number;
}

type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

/**
 * WebSocket connection hook for real-time marketplace updates
 */
export function useWebSocket(options: UseWebSocketOptions = {}) {
  const {
    chainId,
    onEvent,
    autoReconnect = true,
    reconnectInterval = 5000,
  } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");

  const connect = useCallback(() => {
    // Close existing connection
    if (wsRef.current) {
      wsRef.current.close();
    }

    // Build WebSocket URL
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const apiHost = process.env.NEXT_PUBLIC_API_URL?.replace(/^https?:\/\//, "") || "localhost:8080";
    const wsUrl = `${protocol}//${apiHost}/ws${chainId ? `?chainId=${chainId}` : ""}`;

    setStatus("connecting");

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus("connected");
        console.log("[WebSocket] Connected");
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as WebSocketEvent;

          // Call custom handler if provided
          if (onEvent) {
            onEvent(data);
          }

          // Auto-invalidate relevant queries based on event type
          invalidateQueriesForEvent(data);
        } catch (err) {
          console.error("[WebSocket] Failed to parse message:", err);
        }
      };

      ws.onerror = (error) => {
        console.error("[WebSocket] Error:", error);
        setStatus("error");
      };

      ws.onclose = () => {
        setStatus("disconnected");
        console.log("[WebSocket] Disconnected");

        // Auto-reconnect if enabled
        if (autoReconnect) {
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log("[WebSocket] Attempting to reconnect...");
            connect();
          }, reconnectInterval);
        }
      };
    } catch (err) {
      console.error("[WebSocket] Failed to connect:", err);
      setStatus("error");
    }
  }, [chainId, onEvent, autoReconnect, reconnectInterval]);

  const disconnect = useCallback(() => {
    // Clear reconnect timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    // Close connection
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setStatus("disconnected");
  }, []);

  const invalidateQueriesForEvent = useCallback(
    (event: WebSocketEvent) => {
      const { type, data } = event;

      // Extract common data
      const eventData = data as ListingEventData | OfferEventData;
      const { collectionAddress, tokenId, chainId: eventChainId } = eventData;

      switch (type) {
        case "listing:created":
        case "listing:canceled":
        case "listing:sold":
          // Invalidate listing queries
          queryClient.invalidateQueries({ queryKey: ["listings"] });
          if (collectionAddress && tokenId) {
            queryClient.invalidateQueries({
              queryKey: ["listings", "token", eventChainId, collectionAddress, tokenId],
            });
          }
          if (collectionAddress) {
            queryClient.invalidateQueries({
              queryKey: ["listings", "collection", eventChainId, collectionAddress],
            });
          }
          break;

        case "offer:created":
        case "offer:canceled":
        case "offer:accepted":
          // Invalidate offer queries
          queryClient.invalidateQueries({ queryKey: ["offers"] });
          if (collectionAddress && tokenId) {
            queryClient.invalidateQueries({
              queryKey: ["offers", "token", eventChainId, collectionAddress, tokenId],
            });
          }
          if (collectionAddress) {
            queryClient.invalidateQueries({
              queryKey: ["offers", "collection", eventChainId, collectionAddress],
            });
          }
          break;
      }
    },
    [queryClient]
  );

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return {
    status,
    connect,
    disconnect,
    isConnected: status === "connected",
  };
}

/**
 * Hook for subscribing to specific token events
 */
export function useTokenEvents(
  chainId: number,
  collectionAddress: string,
  tokenId: string,
  options: { onEvent?: (event: WebSocketEvent) => void } = {}
) {
  const { onEvent } = options;

  const handleEvent = useCallback(
    (event: WebSocketEvent) => {
      const data = event.data as ListingEventData | OfferEventData;

      // Filter events for this specific token
      if (
        data.chainId === chainId &&
        data.collectionAddress.toLowerCase() === collectionAddress.toLowerCase() &&
        data.tokenId === tokenId
      ) {
        onEvent?.(event);
      }
    },
    [chainId, collectionAddress, tokenId, onEvent]
  );

  return useWebSocket({
    chainId,
    onEvent: handleEvent,
  });
}

/**
 * Hook for subscribing to collection events
 */
export function useCollectionEvents(
  chainId: number,
  collectionAddress: string,
  options: { onEvent?: (event: WebSocketEvent) => void } = {}
) {
  const { onEvent } = options;

  const handleEvent = useCallback(
    (event: WebSocketEvent) => {
      const data = event.data as ListingEventData | OfferEventData;

      // Filter events for this collection
      if (
        data.chainId === chainId &&
        data.collectionAddress.toLowerCase() === collectionAddress.toLowerCase()
      ) {
        onEvent?.(event);
      }
    },
    [chainId, collectionAddress, onEvent]
  );

  return useWebSocket({
    chainId,
    onEvent: handleEvent,
  });
}
