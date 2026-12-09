using Ball.Application.Users;
using Ball.Domain.Users;

namespace Ball.Application.Tests.Users;

public class GetProfileHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private readonly InMemoryUserStore _users = new();

    [Fact]
    public async Task A_user_gets_their_profile()
    {
        var ann = _users.Seed(User.CreateFromGoogle("google-ann", "Ann Smith", null, Now));
        ann.ChangeNickname("Speedy");

        var profile = await new GetProfileHandler(_users).HandleAsync(ann.Id, CancellationToken.None);

        Assert.Equal(new UserProfile(ann.Id, "Ann Smith", "Speedy"), profile);
    }

    [Fact]
    public async Task An_unknown_user_has_no_profile()
    {
        Assert.Null(await new GetProfileHandler(_users).HandleAsync(42, CancellationToken.None));
    }
}
