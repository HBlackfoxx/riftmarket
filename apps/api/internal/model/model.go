package model

import (
	"database/sql"
	"time"
)

// Collection represents an NFT collection
type Collection struct {
	ID                 string         `json:"id"`
	ChainID            int            `json:"chainId"`
	Address            string         `json:"address"`
	Name               string         `json:"name"`
	Symbol             sql.NullString `json:"symbol"`
	Description        sql.NullString `json:"description"`
	ImageURL           sql.NullString `json:"imageUrl"`
	BannerURL          sql.NullString `json:"bannerUrl"`
	ExternalURL        sql.NullString `json:"externalUrl"`
	OwnerAddress       sql.NullString `json:"ownerAddress"`
	IsVerified         bool           `json:"isVerified"`         // Computed: verificationStatus == "verified"
	VerificationStatus string         `json:"verificationStatus"` // unverified, pending, verified, blocked
	VerifiedAt         sql.NullTime   `json:"verifiedAt"`
	VerifiedBy         sql.NullString `json:"verifiedBy"`
	FloorPrice         sql.NullString `json:"floorPrice"`
	TotalVolume        sql.NullString `json:"totalVolume"`
	OwnerCount         sql.NullInt64  `json:"ownerCount"`
	TokenCount         sql.NullInt64  `json:"tokenCount"`
	CreatedAt          time.Time      `json:"createdAt"`
	UpdatedAt          time.Time      `json:"updatedAt"`
}

// Token represents an NFT token
type Token struct {
	ID                string         `json:"id"`
	ChainID           int            `json:"chainId"`
	CollectionAddress string         `json:"collectionAddress"`
	TokenID           string         `json:"tokenId"`
	OwnerAddress      string         `json:"ownerAddress"`
	Name              sql.NullString `json:"name"`
	Description       sql.NullString `json:"description"`
	ImageURL          sql.NullString `json:"imageUrl"`
	AnimationURL      sql.NullString `json:"animationUrl"`
	MetadataURI       sql.NullString `json:"metadataUri"`
	RarityRank        sql.NullInt64  `json:"rarityRank"`
	RarityScore       sql.NullFloat64 `json:"rarityScore"`
	CreatedAt         time.Time      `json:"createdAt"`
	UpdatedAt         time.Time      `json:"updatedAt"`
}

// Listing represents a marketplace listing
type Listing struct {
	ID                string         `json:"id"`
	ChainID           int            `json:"chainId"`
	CollectionAddress string         `json:"collectionAddress"`
	TokenID           string         `json:"tokenId"`
	MakerAddress      string         `json:"makerAddress"`
	TakerAddress      sql.NullString `json:"takerAddress"`
	PaymentToken      string         `json:"paymentToken"`
	Price             string         `json:"price"`
	Salt              string         `json:"salt"`
	StartTime         time.Time      `json:"startTime"`
	EndTime           time.Time      `json:"endTime"`
	OrderHash         string         `json:"orderHash"`
	Signature         string         `json:"signature"`
	Status            string         `json:"status"`
	CreatedAt         time.Time      `json:"createdAt"`
	UpdatedAt         time.Time      `json:"updatedAt"`
}

// User represents a marketplace user
type User struct {
	ID            string         `json:"id"`
	Address       string         `json:"address"`
	Username      sql.NullString `json:"username"`
	Bio           sql.NullString `json:"bio"`
	AvatarURL     sql.NullString `json:"avatarUrl"`
	BannerURL     sql.NullString `json:"bannerUrl"`
	TwitterHandle sql.NullString `json:"twitterHandle"`
	DiscordHandle sql.NullString `json:"discordHandle"`
	WebsiteURL    sql.NullString `json:"websiteUrl"`
	Nonce         string         `json:"nonce"`
	CreatedAt     time.Time      `json:"createdAt"`
	UpdatedAt     time.Time      `json:"updatedAt"`
}

// Offer represents a marketplace offer
type Offer struct {
	ID                string         `json:"id"`
	ChainID           int            `json:"chainId"`
	CollectionAddress string         `json:"collectionAddress"`
	TokenID           sql.NullString `json:"tokenId"` // Null for collection offers
	MakerAddress      string         `json:"makerAddress"`
	PaymentToken      string         `json:"paymentToken"`
	Price             string         `json:"price"`
	Salt              string         `json:"salt"`
	StartTime         time.Time      `json:"startTime"`
	EndTime           time.Time      `json:"endTime"`
	OrderHash         string         `json:"orderHash"`
	Signature         string         `json:"signature"`
	Status            string         `json:"status"`
	CreatedAt         time.Time      `json:"createdAt"`
	UpdatedAt         time.Time      `json:"updatedAt"`
}

// Activity represents marketplace activity (sales, listings, offers, transfers)
type Activity struct {
	ID                string         `json:"id"`
	ChainID           int            `json:"chainId"`
	CollectionAddress string         `json:"collectionAddress"`
	TokenID           string         `json:"tokenId"`
	Type              string         `json:"type"` // sale, listing, offer, transfer
	FromAddress       string         `json:"fromAddress"`
	ToAddress         sql.NullString `json:"toAddress"`
	Price             sql.NullString `json:"price"`
	PaymentToken      sql.NullString `json:"paymentToken"`
	TxHash            sql.NullString `json:"txHash"`
	BlockNumber       sql.NullInt64  `json:"blockNumber"`
	Timestamp         time.Time      `json:"timestamp"`
	CreatedAt         time.Time      `json:"createdAt"`
}

// BridgeTransfer represents a cross-chain NFT transfer
type BridgeTransfer struct {
	ID                string         `json:"id"`
	SourceChainID     int            `json:"sourceChainId"`
	DestChainID       int            `json:"destChainId"`
	CollectionAddress string         `json:"collectionAddress"`
	TokenID           string         `json:"tokenId"`
	SenderAddress     string         `json:"senderAddress"`
	ReceiverAddress   string         `json:"receiverAddress"`
	LZGUID            sql.NullString `json:"lzGuid"`
	SourceTxHash      sql.NullString `json:"sourceTxHash"`
	DestTxHash        sql.NullString `json:"destTxHash"`
	Status            string         `json:"status"` // pending, sent, delivered, completed, failed
	NativeFee         sql.NullString `json:"nativeFee"`
	ErrorMessage      sql.NullString `json:"errorMessage"`
	CreatedAt         time.Time      `json:"createdAt"`
	UpdatedAt         time.Time      `json:"updatedAt"`
	CompletedAt       sql.NullTime   `json:"completedAt"`
}

// BridgeCollectionMapping maps original collections to wrapped collections
type BridgeCollectionMapping struct {
	ID                 string    `json:"id"`
	OriginalChainID    int       `json:"originalChainId"`
	OriginalCollection string    `json:"originalCollection"`
	WrappedChainID     int       `json:"wrappedChainId"`
	WrappedCollection  string    `json:"wrappedCollection"`
	IsActive           bool      `json:"isActive"`
	CreatedAt          time.Time `json:"createdAt"`
	UpdatedAt          time.Time `json:"updatedAt"`
}
