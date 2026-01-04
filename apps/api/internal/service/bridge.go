package service

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/repository"
)

// LayerZero endpoint IDs for supported chains
var ChainToEID = map[int]uint32{
	1:        30101, // Ethereum mainnet
	8453:     30184, // Base mainnet
	42161:    30110, // Arbitrum mainnet
	10:       30111, // Optimism mainnet
	137:      30109, // Polygon mainnet
	11155111: 40161, // Sepolia testnet
	84532:    40245, // Base Sepolia testnet
}

// BridgeService handles bridge operations
type BridgeService struct {
	repo  *repository.BridgeRepository
	redis *redis.Client
}

// NewBridgeService creates a new bridge service
func NewBridgeService(repo *repository.BridgeRepository, redis *redis.Client) *BridgeService {
	return &BridgeService{
		repo:  repo,
		redis: redis,
	}
}

// ============================================================================
// Transfer Operations
// ============================================================================

// CreateTransfer creates a new bridge transfer record
func (s *BridgeService) CreateTransfer(ctx context.Context, transfer *model.BridgeTransfer) error {
	// Validate chain IDs
	if _, ok := ChainToEID[transfer.SourceChainID]; !ok {
		return errors.New("unsupported source chain")
	}
	if _, ok := ChainToEID[transfer.DestChainID]; !ok {
		return errors.New("unsupported destination chain")
	}

	// Set default status
	if transfer.Status == "" {
		transfer.Status = "pending"
	}

	return s.repo.CreateTransfer(ctx, transfer)
}

// GetTransfer retrieves a transfer by ID
func (s *BridgeService) GetTransfer(ctx context.Context, id string) (*model.BridgeTransfer, error) {
	return s.repo.GetTransferByID(ctx, id)
}

// GetTransferByLZGUID retrieves a transfer by LayerZero GUID
func (s *BridgeService) GetTransferByLZGUID(ctx context.Context, guid string) (*model.BridgeTransfer, error) {
	return s.repo.GetTransferByLZGUID(ctx, guid)
}

// ListTransfersByUser lists all transfers for a user (both sent and received)
func (s *BridgeService) ListTransfersByUser(ctx context.Context, address string, limit, offset int) ([]model.BridgeTransfer, error) {
	// Get sent transfers
	sent, err := s.repo.ListTransfersBySender(ctx, address, limit, offset)
	if err != nil {
		return nil, err
	}

	// Get received transfers
	received, err := s.repo.ListTransfersByReceiver(ctx, address, limit, offset)
	if err != nil {
		return nil, err
	}

	// Merge and deduplicate (in case sender == receiver)
	seen := make(map[string]bool)
	var transfers []model.BridgeTransfer

	for _, t := range sent {
		if !seen[t.ID] {
			seen[t.ID] = true
			transfers = append(transfers, t)
		}
	}
	for _, t := range received {
		if !seen[t.ID] {
			seen[t.ID] = true
			transfers = append(transfers, t)
		}
	}

	return transfers, nil
}

// UpdateTransferStatus updates the status of a transfer
func (s *BridgeService) UpdateTransferStatus(ctx context.Context, id, status string) error {
	return s.repo.UpdateTransferStatus(ctx, id, status)
}

// CompleteTransfer marks a transfer as completed
func (s *BridgeService) CompleteTransfer(ctx context.Context, id, destTxHash string) error {
	return s.repo.UpdateTransferCompleted(ctx, id, destTxHash)
}

// FailTransfer marks a transfer as failed
func (s *BridgeService) FailTransfer(ctx context.Context, id, errorMsg string) error {
	return s.repo.UpdateTransferFailed(ctx, id, errorMsg)
}

// ============================================================================
// Collection Mappings
// ============================================================================

// GetCollectionMapping gets the wrapped collection for bridging
func (s *BridgeService) GetCollectionMapping(ctx context.Context, originalChainID int, originalCollection string, destChainID int) (*model.BridgeCollectionMapping, error) {
	mapping, err := s.repo.GetCollectionMapping(ctx, originalChainID, originalCollection, destChainID)
	if err == sql.ErrNoRows {
		return nil, nil // Not found, but not an error
	}
	return mapping, err
}

// ListSupportedDestinations lists destination chains where a collection can be bridged
func (s *BridgeService) ListSupportedDestinations(ctx context.Context, originalChainID int, originalCollection string) ([]model.BridgeCollectionMapping, error) {
	return s.repo.ListCollectionMappings(ctx, originalChainID, originalCollection)
}

// IsBridgeSupported checks if bridging is supported for a collection to a destination
func (s *BridgeService) IsBridgeSupported(ctx context.Context, originalChainID int, originalCollection string, destChainID int) (bool, error) {
	mapping, err := s.GetCollectionMapping(ctx, originalChainID, originalCollection, destChainID)
	if err != nil {
		return false, err
	}
	return mapping != nil, nil
}

// ============================================================================
// Fee Estimation
// ============================================================================

// EstimateBridgeFee estimates the LayerZero fee for bridging
func (s *BridgeService) EstimateBridgeFee(ctx context.Context, sourceChainID, destChainID int) (*BridgeFeeEstimate, error) {
	srcEID, ok := ChainToEID[sourceChainID]
	if !ok {
		return nil, errors.New("unsupported source chain")
	}
	dstEID, ok := ChainToEID[destChainID]
	if !ok {
		return nil, errors.New("unsupported destination chain")
	}

	// Check cache first
	cacheKey := fmt.Sprintf("bridge:fee:%d:%d", srcEID, dstEID)
	if cached, err := s.redis.Get(ctx, cacheKey).Result(); err == nil {
		var estimate BridgeFeeEstimate
		if json.Unmarshal([]byte(cached), &estimate) == nil {
			return &estimate, nil
		}
	}

	// Fetch from LayerZero API
	estimate, err := s.fetchLZFeeEstimate(ctx, srcEID, dstEID)
	if err != nil {
		// Return a default estimate if API fails
		return &BridgeFeeEstimate{
			SourceChainID: sourceChainID,
			DestChainID:   destChainID,
			NativeFee:     "0.001", // Default estimate in ETH
			USDFee:        "3.00",  // Approximate USD
			GasLimit:      200000,
		}, nil
	}

	// Cache for 1 minute
	if data, err := json.Marshal(estimate); err == nil {
		s.redis.Set(ctx, cacheKey, data, time.Minute)
	}

	return estimate, nil
}

// BridgeFeeEstimate represents the estimated fee for bridging
type BridgeFeeEstimate struct {
	SourceChainID int    `json:"sourceChainId"`
	DestChainID   int    `json:"destChainId"`
	NativeFee     string `json:"nativeFee"`     // Fee in native token (ETH)
	LZTokenFee    string `json:"lzTokenFee"`    // Fee in LZ token (if using)
	USDFee        string `json:"usdFee"`        // Approximate USD value
	GasLimit      uint64 `json:"gasLimit"`      // Recommended gas limit
}

// fetchLZFeeEstimate fetches fee estimate from LayerZero API
func (s *BridgeService) fetchLZFeeEstimate(ctx context.Context, srcEID, dstEID uint32) (*BridgeFeeEstimate, error) {
	// LayerZero Scan API for fee estimation
	url := fmt.Sprintf("https://api.layerzero.network/v1/fee?srcEid=%d&dstEid=%d", srcEID, dstEID)

	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, err
	}

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("LayerZero API returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	var result struct {
		NativeFee string `json:"nativeFee"`
	}
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, err
	}

	return &BridgeFeeEstimate{
		NativeFee: result.NativeFee,
		GasLimit:  200000,
	}, nil
}

// ============================================================================
// Transfer Status Tracking
// ============================================================================

// GetTransferStatus checks the status of a transfer via LayerZero Scan
func (s *BridgeService) GetTransferStatus(ctx context.Context, lzGUID string) (*TransferStatus, error) {
	// Check cache first
	cacheKey := fmt.Sprintf("bridge:status:%s", lzGUID)
	if cached, err := s.redis.Get(ctx, cacheKey).Result(); err == nil {
		var status TransferStatus
		if json.Unmarshal([]byte(cached), &status) == nil {
			return &status, nil
		}
	}

	// Fetch from LayerZero Scan API
	status, err := s.fetchLZTransferStatus(ctx, lzGUID)
	if err != nil {
		return nil, err
	}

	// Cache based on status (shorter for pending, longer for completed)
	ttl := 30 * time.Second
	if status.Status == "DELIVERED" || status.Status == "FAILED" {
		ttl = 5 * time.Minute
	}

	if data, err := json.Marshal(status); err == nil {
		s.redis.Set(ctx, cacheKey, data, ttl)
	}

	return status, nil
}

// TransferStatus represents the status from LayerZero
type TransferStatus struct {
	GUID            string    `json:"guid"`
	Status          string    `json:"status"` // INFLIGHT, CONFIRMING, DELIVERED, FAILED
	SourceChainID   int       `json:"sourceChainId"`
	DestChainID     int       `json:"destChainId"`
	SourceTxHash    string    `json:"sourceTxHash"`
	DestTxHash      string    `json:"destTxHash"`
	CreatedAt       time.Time `json:"createdAt"`
	DeliveredAt     time.Time `json:"deliveredAt,omitempty"`
	ConfirmationsRequired int `json:"confirmationsRequired"`
	ConfirmationsCurrent  int `json:"confirmationsCurrent"`
}

// fetchLZTransferStatus fetches transfer status from LayerZero Scan API
func (s *BridgeService) fetchLZTransferStatus(ctx context.Context, guid string) (*TransferStatus, error) {
	url := fmt.Sprintf("https://api-mainnet.layerzero-scan.com/tx/%s", guid)

	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, err
	}

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return &TransferStatus{
			GUID:   guid,
			Status: "PENDING",
		}, nil
	}

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("LayerZero Scan API returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	var result struct {
		Messages []struct {
			Status    string `json:"status"`
			SrcTxHash string `json:"srcTxHash"`
			DstTxHash string `json:"dstTxHash"`
			SrcEID    int    `json:"srcEid"`
			DstEID    int    `json:"dstEid"`
		} `json:"messages"`
	}
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, err
	}

	if len(result.Messages) == 0 {
		return &TransferStatus{
			GUID:   guid,
			Status: "PENDING",
		}, nil
	}

	msg := result.Messages[0]
	return &TransferStatus{
		GUID:          guid,
		Status:        msg.Status,
		SourceTxHash:  msg.SrcTxHash,
		DestTxHash:    msg.DstTxHash,
		SourceChainID: msg.SrcEID,
		DestChainID:   msg.DstEID,
	}, nil
}
