package config

import (
	"os"
	"strconv"
	"strings"
)

// Config holds all configuration for the API
type Config struct {
	// Server
	Host        string
	Port        string
	Environment string

	// Database
	DatabaseURL string
	RedisURL    string

	// Security
	JWTSecret     string
	SessionSecret string
	CORSOrigins   []string

	// Rate limiting
	RateLimit RateLimitConfig

	// Blockchain
	RPCs map[string]string

	// External APIs
	AlchemyAPIKey string
}

// RateLimitConfig holds rate limiting configuration
type RateLimitConfig struct {
	WindowSeconds  int
	MaxRequests    int
	MaxRequestsAuth int
}

// Load loads configuration from environment variables
func Load() (*Config, error) {
	cfg := &Config{
		// Server
		Host:        getEnv("API_HOST", "0.0.0.0"),
		Port:        getEnv("API_PORT", "8080"),
		Environment: getEnv("API_ENV", "development"),

		// Database
		DatabaseURL: getEnv("DATABASE_URL", "postgresql://riftmarket:riftmarket@localhost:5433/riftmarket?sslmode=disable"),
		RedisURL:    getEnv("REDIS_URL", "redis://localhost:6379"),

		// Security
		JWTSecret:     getEnv("JWT_SECRET", "change-me-in-production"),
		SessionSecret: getEnv("SESSION_SECRET", "change-me-in-production"),
		CORSOrigins:   strings.Split(getEnv("CORS_ORIGINS", "http://localhost:3000"), ","),

		// Rate limiting
		RateLimit: RateLimitConfig{
			WindowSeconds:   getEnvInt("RATE_LIMIT_WINDOW", 60),
			MaxRequests:     getEnvInt("RATE_LIMIT_MAX", 100),
			MaxRequestsAuth: getEnvInt("RATE_LIMIT_MAX_AUTH", 200),
		},

		// Blockchain RPCs
		RPCs: map[string]string{
			"ethereum": getEnv("RPC_ETHEREUM", ""),
			"base":     getEnv("RPC_BASE", ""),
			"arbitrum": getEnv("RPC_ARBITRUM", ""),
			"optimism": getEnv("RPC_OPTIMISM", ""),
			"polygon":  getEnv("RPC_POLYGON", ""),
			"sepolia":  getEnv("RPC_SEPOLIA", ""),
		},

		// External APIs
		AlchemyAPIKey: getEnv("ALCHEMY_API_KEY", ""),
	}

	return cfg, nil
}

// IsDevelopment returns true if running in development mode
func (c *Config) IsDevelopment() bool {
	return c.Environment == "development"
}

// IsProduction returns true if running in production mode
func (c *Config) IsProduction() bool {
	return c.Environment == "production"
}

func getEnv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	if value := os.Getenv(key); value != "" {
		if i, err := strconv.Atoi(value); err == nil {
			return i
		}
	}
	return fallback
}
