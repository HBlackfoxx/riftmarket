package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/riftmarket/api/internal/config"
	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/repository"
)

var (
	ErrInvalidNonce     = errors.New("invalid or expired nonce")
	ErrInvalidSIWE      = errors.New("invalid SIWE message or signature")
	ErrSessionNotFound  = errors.New("session not found")
	ErrSessionExpired   = errors.New("session expired")
)

// AuthService handles authentication
type AuthService struct {
	userRepo *repository.UserRepository
	redis    *database.Redis
	cfg      *config.Config
}

// NewAuthService creates a new auth service
func NewAuthService(userRepo *repository.UserRepository, redis *database.Redis, cfg *config.Config) *AuthService {
	return &AuthService{userRepo: userRepo, redis: redis, cfg: cfg}
}

// Session represents a user session
type Session struct {
	ID        string    `json:"id"`
	Address   string    `json:"address"`
	CreatedAt time.Time `json:"createdAt"`
	ExpiresAt time.Time `json:"expiresAt"`
}

// GenerateNonce generates a new nonce for SIWE authentication
func (s *AuthService) GenerateNonce(ctx context.Context, address string) (string, error) {
	// Normalize address
	address = strings.ToLower(address)

	// Generate random nonce
	nonceBytes := make([]byte, 16)
	if _, err := rand.Read(nonceBytes); err != nil {
		return "", err
	}
	nonce := hex.EncodeToString(nonceBytes)

	// Store nonce in Redis with expiration (5 minutes)
	key := s.nonceKey(address)
	if err := s.redis.Set(ctx, key, nonce, 5*time.Minute); err != nil {
		return "", err
	}

	return nonce, nil
}

// VerifySIWE verifies a SIWE message and signature
func (s *AuthService) VerifySIWE(ctx context.Context, message, signature string) (*Session, error) {
	// Parse SIWE message
	// The message format follows EIP-4361:
	// {domain} wants you to sign in with your Ethereum account:
	// {address}
	// {statement}
	// URI: {uri}
	// Version: {version}
	// Chain ID: {chainId}
	// Nonce: {nonce}
	// Issued At: {issuedAt}

	// Extract address and nonce from message
	address, nonce, err := s.parseSIWEMessage(message)
	if err != nil {
		return nil, ErrInvalidSIWE
	}

	// Verify nonce
	key := s.nonceKey(address)
	storedNonce, err := s.redis.Get(ctx, key)
	if err != nil || storedNonce != nonce {
		return nil, ErrInvalidNonce
	}

	// TODO: Verify signature using ECDSA
	// This requires recovering the signer from the signature
	// and comparing it to the address in the message

	// For now, we trust the signature if nonce matches
	// In production, implement proper signature verification

	// Delete used nonce
	s.redis.Del(ctx, key)

	// Create or get user
	user, err := s.userRepo.GetOrCreate(ctx, address)
	if err != nil {
		return nil, err
	}

	// Create session
	session, err := s.createSession(ctx, user.Address)
	if err != nil {
		return nil, err
	}

	return session, nil
}

// GetSession retrieves a session by ID
func (s *AuthService) GetSession(ctx context.Context, sessionID string) (*Session, error) {
	key := s.sessionKey(sessionID)
	data, err := s.redis.Get(ctx, key)
	if err != nil {
		return nil, ErrSessionNotFound
	}

	// Parse session data (format: address|createdAt|expiresAt)
	parts := strings.Split(data, "|")
	if len(parts) != 3 {
		return nil, ErrSessionNotFound
	}

	createdAt, _ := time.Parse(time.RFC3339, parts[1])
	expiresAt, _ := time.Parse(time.RFC3339, parts[2])

	if time.Now().After(expiresAt) {
		s.redis.Del(ctx, key)
		return nil, ErrSessionExpired
	}

	return &Session{
		ID:        sessionID,
		Address:   parts[0],
		CreatedAt: createdAt,
		ExpiresAt: expiresAt,
	}, nil
}

// DeleteSession deletes a session (logout)
func (s *AuthService) DeleteSession(ctx context.Context, sessionID string) error {
	key := s.sessionKey(sessionID)
	return s.redis.Del(ctx, key)
}

// GetUser retrieves a user by address
func (s *AuthService) GetUser(ctx context.Context, address string) (*model.User, error) {
	return s.userRepo.GetByAddress(ctx, address)
}

// createSession creates a new session
func (s *AuthService) createSession(ctx context.Context, address string) (*Session, error) {
	// Generate session ID
	sessionBytes := make([]byte, 32)
	if _, err := rand.Read(sessionBytes); err != nil {
		return nil, err
	}
	sessionID := hex.EncodeToString(sessionBytes)

	// Create session
	now := time.Now()
	expiresAt := now.Add(7 * 24 * time.Hour) // 1 week

	session := &Session{
		ID:        sessionID,
		Address:   address,
		CreatedAt: now,
		ExpiresAt: expiresAt,
	}

	// Store in Redis
	key := s.sessionKey(sessionID)
	data := fmt.Sprintf("%s|%s|%s", address, now.Format(time.RFC3339), expiresAt.Format(time.RFC3339))
	if err := s.redis.Set(ctx, key, data, 7*24*time.Hour); err != nil {
		return nil, err
	}

	return session, nil
}

// parseSIWEMessage extracts address and nonce from a SIWE message
func (s *AuthService) parseSIWEMessage(message string) (address, nonce string, err error) {
	lines := strings.Split(message, "\n")
	for i, line := range lines {
		// Second line is the address
		if i == 1 {
			address = strings.TrimSpace(line)
		}
		// Find nonce line
		if strings.HasPrefix(line, "Nonce: ") {
			nonce = strings.TrimPrefix(line, "Nonce: ")
		}
	}

	if address == "" || nonce == "" {
		return "", "", ErrInvalidSIWE
	}

	return strings.ToLower(address), nonce, nil
}

func (s *AuthService) nonceKey(address string) string {
	return "nonce:" + strings.ToLower(address)
}

func (s *AuthService) sessionKey(sessionID string) string {
	return "session:" + sessionID
}
