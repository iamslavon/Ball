using Ball.Application.Users;
using Ball.Domain.Users;

namespace Ball.Application.Auth;

/// <summary>Signs a player in with a Google ID token: finds or creates their user and issues the app's own access token.</summary>
public sealed class SignInWithGoogleHandler(
    IGoogleTokenValidator google,
    IUserStore users,
    IAccessTokenIssuer tokens,
    TimeProvider time)
{
    /// <returns>Null if Google does not vouch for the token.</returns>
    public async Task<SignInResult?> HandleAsync(string idToken, CancellationToken cancellationToken)
    {
        if (await google.ValidateAsync(idToken, cancellationToken) is not { } identity) return null;

        var now = time.GetUtcNow();
        var user = await users.FindByGoogleSubjectAsync(identity.Subject, cancellationToken);
        if (user is null)
        {
            user = User.CreateFromGoogle(identity.Subject, identity.Name, identity.Email, now);
            users.Add(user);
        }
        else
        {
            user.RecordSignIn(identity.Name, identity.Email, now);
        }
        await users.SaveChangesAsync(cancellationToken);

        return new SignInResult(tokens.Issue(user), UserProfile.From(user));
    }
}
