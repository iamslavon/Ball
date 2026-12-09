using Ball.Application.Auth;
using Ball.Application.Tests.Users;
using Ball.Application.Users;
using Ball.Domain.Users;

namespace Ball.Application.Tests.Auth;

public class SignInWithGoogleHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private readonly InMemoryUserStore _users = new();
    private readonly FakeGoogleTokenValidator _google = new FakeGoogleTokenValidator()
        .Accept("ann-token", new GoogleIdentity("google-ann", "Ann Smith", "ann@example.com"));

    private SignInWithGoogleHandler Handler(DateTimeOffset now) =>
        new(_google, _users, new FakeAccessTokenIssuer(now), new FixedTime(now));

    [Fact]
    public async Task A_first_sign_in_creates_the_user_from_the_google_profile_and_gives_an_access_token()
    {
        var result = await Handler(Now).HandleAsync("ann-token", CancellationToken.None);

        var user = Assert.Single(_users.Saved);
        Assert.Equal("google-ann", user.GoogleSubject);
        Assert.Equal("Ann Smith", user.Name);
        Assert.Equal("ann@example.com", user.Email);
        Assert.NotNull(result);
        Assert.Equal(new AccessToken($"token-for-{user.Id}", Now.AddHours(1)), result.AccessToken);
        Assert.Equal(new UserProfile(user.Id, "Ann Smith", "Ann Smith"), result.User);
    }

    [Fact]
    public async Task Signing_in_again_finds_the_same_user_and_keeps_their_nickname()
    {
        var ann = _users.Seed(User.CreateFromGoogle("google-ann", "Ann", "old@example.com", Now));
        ann.ChangeNickname("Speedy");

        var result = await Handler(Now.AddDays(1)).HandleAsync("ann-token", CancellationToken.None);

        Assert.Single(_users.Saved);
        Assert.Equal(new UserProfile(ann.Id, "Ann Smith", "Speedy"), result!.User);
        Assert.Equal("ann@example.com", ann.Email);
        Assert.Equal(Now.AddDays(1), ann.LastSignInAt);
        Assert.Equal(1, _users.SaveCount);
    }

    [Fact]
    public async Task A_token_google_does_not_vouch_for_is_refused_and_nothing_is_stored()
    {
        var result = await Handler(Now).HandleAsync("forged-token", CancellationToken.None);

        Assert.Null(result);
        Assert.Empty(_users.Saved);
        Assert.Equal(0, _users.SaveCount);
    }
}
