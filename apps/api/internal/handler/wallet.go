package handler

import (
	"strconv"

	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/service"
)

// WalletHandler handles wallet-related endpoints (owned NFTs, etc.)
type WalletHandler struct {
	alchemyService *service.AlchemyService
}

// NewWalletHandler creates a new wallet handler
func NewWalletHandler(alchemyService *service.AlchemyService) *WalletHandler {
	return &WalletHandler{alchemyService: alchemyService}
}

// OwnedNFTsResponse represents the response for owned NFTs endpoint
type OwnedNFTsResponse struct {
	NFTs       []NFTItem `json:"nfts"`
	TotalCount int       `json:"totalCount"`
	PageKey    string    `json:"pageKey,omitempty"`
}

// NFTItem represents a normalized NFT item for the frontend
type NFTItem struct {
	ChainID           int           `json:"chainId"`
	ContractAddress   string        `json:"contractAddress"`
	TokenID           string        `json:"tokenId"`
	TokenType         string        `json:"tokenType"`
	Name              string        `json:"name"`
	Description       string        `json:"description"`
	ImageURL          string        `json:"imageUrl"`
	ThumbnailURL      string        `json:"thumbnailUrl"`
	TokenURI          string        `json:"tokenUri"`
	Balance           string        `json:"balance"`
	Collection        *CollectionInfo `json:"collection,omitempty"`
}

// CollectionInfo represents collection metadata
type CollectionInfo struct {
	Name           string  `json:"name"`
	Symbol         string  `json:"symbol"`
	ImageURL       string  `json:"imageUrl"`
	BannerURL      string  `json:"bannerUrl"`
	FloorPrice     float64 `json:"floorPrice"`
	IsVerified     bool    `json:"isVerified"`
}

// GetOwnedNFTs fetches NFTs owned by a wallet address using Alchemy API
func (h *WalletHandler) GetOwnedNFTs(c fiber.Ctx) error {
	ownerAddress := c.Params("address")
	if ownerAddress == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_address",
			"message": "Owner address is required",
		})
	}

	chainIDStr := c.Query("chainId", "1") // Default to Ethereum mainnet
	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	pageKey := c.Query("pageKey", "")
	pageSize, _ := strconv.Atoi(c.Query("pageSize", "20"))
	if pageSize <= 0 {
		pageSize = 20
	}
	if pageSize > 100 {
		pageSize = 100
	}

	// Check if Alchemy is configured
	if !h.alchemyService.IsConfigured() {
		return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
			"error":   "service_unavailable",
			"message": "NFT API is not configured",
		})
	}

	// Fetch from Alchemy
	result, err := h.alchemyService.GetOwnedNFTs(c.Context(), chainID, ownerAddress, pageKey, pageSize)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": err.Error(),
		})
	}

	// Transform to our normalized format
	nfts := make([]NFTItem, 0, len(result.OwnedNFTs))
	for _, alchemyNFT := range result.OwnedNFTs {
		nft := NFTItem{
			ChainID:         chainID,
			ContractAddress: alchemyNFT.Contract.Address,
			TokenID:         alchemyNFT.TokenID,
			TokenType:       alchemyNFT.TokenType,
			Name:            alchemyNFT.Name,
			Description:     alchemyNFT.Description,
			Balance:         alchemyNFT.Balance,
		}

		// Get best image URL
		if alchemyNFT.Image.CachedURL != "" {
			nft.ImageURL = alchemyNFT.Image.CachedURL
		} else if alchemyNFT.Image.OriginalURL != "" {
			nft.ImageURL = alchemyNFT.Image.OriginalURL
		}
		if alchemyNFT.Image.ThumbnailURL != "" {
			nft.ThumbnailURL = alchemyNFT.Image.ThumbnailURL
		}

		// Token URI
		if alchemyNFT.Raw.TokenURI != "" {
			nft.TokenURI = alchemyNFT.Raw.TokenURI
		} else {
			nft.TokenURI = alchemyNFT.TokenURI
		}

		// Collection info from OpenSea metadata if available
		if alchemyNFT.Contract.OpenSeaMetadata != nil {
			osm := alchemyNFT.Contract.OpenSeaMetadata
			nft.Collection = &CollectionInfo{
				Name:       osm.CollectionName,
				Symbol:     alchemyNFT.Contract.Symbol,
				ImageURL:   osm.ImageURL,
				BannerURL:  osm.BannerImageURL,
				FloorPrice: osm.FloorPrice,
				IsVerified: osm.SafelistStatus == "verified",
			}
		} else {
			// Basic collection info
			nft.Collection = &CollectionInfo{
				Name:   alchemyNFT.Contract.Name,
				Symbol: alchemyNFT.Contract.Symbol,
			}
		}

		nfts = append(nfts, nft)
	}

	return c.JSON(OwnedNFTsResponse{
		NFTs:       nfts,
		TotalCount: result.TotalCount,
		PageKey:    result.PageKey,
	})
}

// GetNFTMetadata fetches metadata for a specific NFT
func (h *WalletHandler) GetNFTMetadata(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	contractAddress := c.Params("contract")
	tokenID := c.Params("tokenId")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	if contractAddress == "" || tokenID == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_params",
			"message": "Contract address and token ID are required",
		})
	}

	// Check if Alchemy is configured
	if !h.alchemyService.IsConfigured() {
		return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
			"error":   "service_unavailable",
			"message": "NFT API is not configured",
		})
	}

	alchemyNFT, err := h.alchemyService.GetNFTMetadata(c.Context(), chainID, contractAddress, tokenID)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": err.Error(),
		})
	}

	nft := NFTItem{
		ChainID:         chainID,
		ContractAddress: alchemyNFT.Contract.Address,
		TokenID:         alchemyNFT.TokenID,
		TokenType:       alchemyNFT.TokenType,
		Name:            alchemyNFT.Name,
		Description:     alchemyNFT.Description,
	}

	if alchemyNFT.Image.CachedURL != "" {
		nft.ImageURL = alchemyNFT.Image.CachedURL
	} else if alchemyNFT.Image.OriginalURL != "" {
		nft.ImageURL = alchemyNFT.Image.OriginalURL
	}
	if alchemyNFT.Image.ThumbnailURL != "" {
		nft.ThumbnailURL = alchemyNFT.Image.ThumbnailURL
	}

	if alchemyNFT.Contract.OpenSeaMetadata != nil {
		osm := alchemyNFT.Contract.OpenSeaMetadata
		nft.Collection = &CollectionInfo{
			Name:       osm.CollectionName,
			Symbol:     alchemyNFT.Contract.Symbol,
			ImageURL:   osm.ImageURL,
			BannerURL:  osm.BannerImageURL,
			FloorPrice: osm.FloorPrice,
			IsVerified: osm.SafelistStatus == "verified",
		}
	} else {
		nft.Collection = &CollectionInfo{
			Name:   alchemyNFT.Contract.Name,
			Symbol: alchemyNFT.Contract.Symbol,
		}
	}

	return c.JSON(nft)
}
