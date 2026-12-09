using Ball.Application.Auth;
using Microsoft.AspNetCore.Mvc;

namespace Ball.Api.Controllers.Api;

/// <summary>Sign-in. Playing needs none; it is for things tied to a player, such as saved times.</summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController(SignInWithGoogleHandler signIn) : ControllerBase
{
    /// <summary>Exchanges a Google ID token for the app's own access token.</summary>
    [HttpPost("google")]
    public async Task<ActionResult<SignInResponse>> Google(GoogleSignInRequest request, CancellationToken cancellationToken) =>
        await signIn.HandleAsync(request.IdToken, cancellationToken) is { } result
            ? Ok(new SignInResponse(result.AccessToken.Token, result.AccessToken.ExpiresAt, result.User))
            : Problem("Google sign-in failed. Try again.", statusCode: StatusCodes.Status401Unauthorized);
}
