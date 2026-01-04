package service

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"time"

	"github.com/riftmarket/api/internal/database"
)

// AlchemyService handles Alchemy NFT API integration
type AlchemyService struct {
	apiKey     string
	redis      *database.Redis
	httpClient *http.Client
}

// NewAlchemyService creates a new Alchemy service
func NewAlchemyService(apiKey string, redis *database.Redis) *AlchemyService {
	return &AlchemyService{
		apiKey: apiKey,
		redis:  redis,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// AlchemyNFT represents an NFT returned from Alchemy API
type AlchemyNFT struct {
	Contract         AlchemyContract   `json:"contract"`
	TokenID          string            `json:"tokenId"`
	TokenType        string            `json:"tokenType"`
	Name             string            `json:"name"`
	Description      string            `json:"description"`
	TokenURI         string            `json:"tokenUri"`
	Image            AlchemyImage      `json:"image"`
	Raw              AlchemyRaw        `json:"raw"`
	Collection       *AlchemyCollInfo  `json:"collection"`
	Balance          string            `json:"balance"`
}

// AlchemyContract represents contract info from Alchemy
type AlchemyContract struct {
	Address          string `json:"address"`
	Name             string `json:"name"`
	Symbol           string `json:"symbol"`
	TokenType        string `json:"tokenType"`
	ContractDeployer string `json:"contractDeployer"`
	DeployedBlockNumber int64 `json:"deployedBlockNumber"`
	OpenSeaMetadata  *AlchemyOpenSeaMeta `json:"openSeaMetadata"`
}

// AlchemyOpenSeaMeta represents OpenSea metadata
type AlchemyOpenSeaMeta struct {
	FloorPrice       float64 `json:"floorPrice"`
	CollectionName   string  `json:"collectionName"`
	CollectionSlug   string  `json:"collectionSlug"`
	SafelistStatus   string  `json:"safelistRequestStatus"`
	ImageURL         string  `json:"imageUrl"`
	Description      string  `json:"description"`
	ExternalURL      string  `json:"externalUrl"`
	BannerImageURL   string  `json:"bannerImageUrl"`
}

// AlchemyImage represents image data from Alchemy
type AlchemyImage struct {
	CachedURL       string `json:"cachedUrl"`
	ThumbnailURL    string `json:"thumbnailUrl"`
	PNGUrl          string `json:"pngUrl"`
	ContentType     string `json:"contentType"`
	Size            int    `json:"size"`
	OriginalURL     string `json:"originalUrl"`
}

// AlchemyRaw represents raw metadata
type AlchemyRaw struct {
	TokenURI  string                 `json:"tokenUri"`
	Metadata  map[string]interface{} `json:"metadata"`
}

// AlchemyCollInfo represents collection info
type AlchemyCollInfo struct {
	Name     string `json:"name"`
	Slug     string `json:"slug"`
	ExternalURL string `json:"externalUrl"`
	BannerImageURL string `json:"bannerImageUrl"`
}

// AlchemyOwnedNFTsResponse represents the API response
type AlchemyOwnedNFTsResponse struct {
	OwnedNFTs  []AlchemyNFT `json:"ownedNfts"`
	TotalCount int          `json:"totalCount"`
	PageKey    string       `json:"pageKey"`
}

// chainToAlchemyNetwork maps chain IDs to Alchemy network names
var chainToAlchemyNetwork = map[int]string{
	1:     "eth-mainnet",
	5:     "eth-goerli",
	11155111: "eth-sepolia",
	137:   "polygon-mainnet",
	80001: "polygon-mumbai",
	42161: "arb-mainnet",
	421614: "arb-sepolia",
	10:    "opt-mainnet",
	11155420: "opt-sepolia",
	8453:  "base-mainnet",
	84532: "base-sepolia",
}

// GetOwnedNFTs fetches NFTs owned by a wallet address
func (s *AlchemyService) GetOwnedNFTs(ctx context.Context, chainID int, ownerAddress string, pageKey string, pageSize int) (*AlchemyOwnedNFTsResponse, error) {
	if s.apiKey == "" {
		return nil, fmt.Errorf("Alchemy API key not configured")
	}

	network, ok := chainToAlchemyNetwork[chainID]
	if !ok {
		return nil, fmt.Errorf("unsupported chain ID: %d", chainID)
	}

	// Try cache first (short cache for real-time data)
	cacheKey := fmt.Sprintf("alchemy:nfts:%d:%s:%s", chainID, ownerAddress, pageKey)
	if cached, err := s.redis.Get(ctx, cacheKey); err == nil && cached != "" {
		var response AlchemyOwnedNFTsResponse
		if json.Unmarshal([]byte(cached), &response) == nil {
			return &response, nil
		}
	}

	// Build request URL
	baseURL := fmt.Sprintf("https://%s.g.alchemy.com/nft/v3/%s/getNFTsForOwner", network, s.apiKey)
	params := url.Values{}
	params.Set("owner", ownerAddress)
	params.Set("withMetadata", "true")
	params.Set("pageSize", fmt.Sprintf("%d", pageSize))
	if pageKey != "" {
		params.Set("pageKey", pageKey)
	}

	reqURL := baseURL + "?" + params.Encode()

	req, err := http.NewRequestWithContext(ctx, "GET", reqURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("Accept", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch NFTs: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("Alchemy API error (status %d): %s", resp.StatusCode, string(body))
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response: %w", err)
	}

	var response AlchemyOwnedNFTsResponse
	if err := json.Unmarshal(body, &response); err != nil {
		return nil, fmt.Errorf("failed to parse response: %w", err)
	}

	// Cache for 30 seconds
	if data, err := json.Marshal(response); err == nil {
		s.redis.Set(ctx, cacheKey, string(data), 30*time.Second)
	}

	return &response, nil
}

// GetNFTMetadata fetches metadata for a specific NFT
func (s *AlchemyService) GetNFTMetadata(ctx context.Context, chainID int, contractAddress, tokenID string) (*AlchemyNFT, error) {
	if s.apiKey == "" {
		return nil, fmt.Errorf("Alchemy API key not configured")
	}

	network, ok := chainToAlchemyNetwork[chainID]
	if !ok {
		return nil, fmt.Errorf("unsupported chain ID: %d", chainID)
	}

	// Try cache first
	cacheKey := fmt.Sprintf("alchemy:nft:%d:%s:%s", chainID, contractAddress, tokenID)
	if cached, err := s.redis.Get(ctx, cacheKey); err == nil && cached != "" {
		var nft AlchemyNFT
		if json.Unmarshal([]byte(cached), &nft) == nil {
			return &nft, nil
		}
	}

	baseURL := fmt.Sprintf("https://%s.g.alchemy.com/nft/v3/%s/getNFTMetadata", network, s.apiKey)
	params := url.Values{}
	params.Set("contractAddress", contractAddress)
	params.Set("tokenId", tokenID)
	params.Set("refreshCache", "false")

	reqURL := baseURL + "?" + params.Encode()

	req, err := http.NewRequestWithContext(ctx, "GET", reqURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("Accept", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch NFT metadata: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("Alchemy API error (status %d): %s", resp.StatusCode, string(body))
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response: %w", err)
	}

	var nft AlchemyNFT
	if err := json.Unmarshal(body, &nft); err != nil {
		return nil, fmt.Errorf("failed to parse response: %w", err)
	}

	// Cache for 5 minutes
	if data, err := json.Marshal(nft); err == nil {
		s.redis.Set(ctx, cacheKey, string(data), 5*time.Minute)
	}

	return &nft, nil
}

// GetContractMetadata fetches metadata for a contract/collection
func (s *AlchemyService) GetContractMetadata(ctx context.Context, chainID int, contractAddress string) (*AlchemyContract, error) {
	if s.apiKey == "" {
		return nil, fmt.Errorf("Alchemy API key not configured")
	}

	network, ok := chainToAlchemyNetwork[chainID]
	if !ok {
		return nil, fmt.Errorf("unsupported chain ID: %d", chainID)
	}

	// Try cache first
	cacheKey := fmt.Sprintf("alchemy:contract:%d:%s", chainID, contractAddress)
	if cached, err := s.redis.Get(ctx, cacheKey); err == nil && cached != "" {
		var contract AlchemyContract
		if json.Unmarshal([]byte(cached), &contract) == nil {
			return &contract, nil
		}
	}

	baseURL := fmt.Sprintf("https://%s.g.alchemy.com/nft/v3/%s/getContractMetadata", network, s.apiKey)
	params := url.Values{}
	params.Set("contractAddress", contractAddress)

	reqURL := baseURL + "?" + params.Encode()

	req, err := http.NewRequestWithContext(ctx, "GET", reqURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("Accept", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch contract metadata: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("Alchemy API error (status %d): %s", resp.StatusCode, string(body))
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response: %w", err)
	}

	var contract AlchemyContract
	if err := json.Unmarshal(body, &contract); err != nil {
		return nil, fmt.Errorf("failed to parse response: %w", err)
	}

	// Cache for 10 minutes
	if data, err := json.Marshal(contract); err == nil {
		s.redis.Set(ctx, cacheKey, string(data), 10*time.Minute)
	}

	return &contract, nil
}

// IsConfigured returns true if Alchemy API key is set
func (s *AlchemyService) IsConfigured() bool {
	return s.apiKey != ""
}
