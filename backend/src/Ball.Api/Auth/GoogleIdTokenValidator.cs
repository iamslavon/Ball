using Ball.Application.Auth;
using Google.Apis.Auth;
using Microsoft.Extensions.Options;

namespace Ball.Api.Auth;

/// <summary>Checks a Google ID token with Google's public keys: signature, issuer, expiry, and that it was issued for this app's client ID.</summary>
public sealed class GoogleIdTokenValidator(IOptions<AuthOptions> options, ILogger<GoogleIdTokenValidator> logger) : IGoogleTokenValidator
{
    public async Task<GoogleIdentity?> ValidateAsync(string idToken, CancellationToken cancellationToken)
    {
        var clientId = options.Value.GoogleClientId;
        if (string.IsNullOrWhiteSpace(clientId))
        {
            logger.LogWarning("Google sign-in attempted, but Auth:GoogleClientId is not configured");
            return null;
        }
        if (string.IsNullOrWhiteSpace(idToken)) return null;

        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, new GoogleJsonWebSignature.ValidationSettings { Audience = [clientId] });
            return new GoogleIdentity(payload.Subject, payload.Name ?? "", payload.Email);
        }
        catch (Exception e) when (e is InvalidJwtException or FormatException or Newtonsoft.Json.JsonException)
        {
            logger.LogInformation("Rejected a Google ID token: {Reason}", e.Message);
            return null;
        }
    }
}
