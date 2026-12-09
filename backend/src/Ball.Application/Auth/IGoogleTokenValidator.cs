namespace Ball.Application.Auth;

/// <summary>Checks a Google ID token (signature, audience, expiry). Implemented in Ball.Api.</summary>
public interface IGoogleTokenValidator
{
    /// <summary>The identity in the token, or null if the token is not a valid Google ID token for this app.</summary>
    Task<GoogleIdentity?> ValidateAsync(string idToken, CancellationToken cancellationToken);
}
