using System.ComponentModel.DataAnnotations;

namespace Ball.Api.Auth;

/// <summary>The "Auth" config section.</summary>
public sealed class AuthOptions
{
    public const string Section = "Auth";
    public const string Issuer = "ball-api";
    public const string Audience = "ball";

    /// <summary>OAuth client ID from Google Cloud Console (Web application). Without it, Google sign-in refuses every token.</summary>
    public string? GoogleClientId { get; set; }

    /// <summary>Secret for signing the app's own access tokens (HMAC-SHA256), at least 32 characters. Keep it out of git in production.</summary>
    [Required, MinLength(32)]
    public string JwtSigningKey { get; set; } = "";

    [Range(1, 365)]
    public int TokenLifetimeDays { get; set; } = 30;
}
