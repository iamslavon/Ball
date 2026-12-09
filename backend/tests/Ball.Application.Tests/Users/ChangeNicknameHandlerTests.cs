using Ball.Application.Users;
using Ball.Domain.Users;

namespace Ball.Application.Tests.Users;

public class ChangeNicknameHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private readonly InMemoryUserStore _users = new();
    private ChangeNicknameHandler Handler => new(_users);

    [Fact]
    public async Task A_user_can_change_their_nickname()
    {
        var ann = _users.Seed(User.CreateFromGoogle("google-ann", "Ann Smith", null, Now));

        var result = await Handler.HandleAsync(ann.Id, " Speedy ", CancellationToken.None);

        Assert.Equal(NicknameChangeStatus.Ok, result.Status);
        Assert.Equal(new UserProfile(ann.Id, "Ann Smith", "Speedy"), result.Profile);
        Assert.Equal("Speedy", ann.Nickname);
        Assert.Equal(1, _users.SaveCount);
    }

    [Fact]
    public async Task An_unusable_nickname_is_refused_with_a_reason_and_nothing_is_stored()
    {
        var ann = _users.Seed(User.CreateFromGoogle("google-ann", "Ann Smith", null, Now));

        var result = await Handler.HandleAsync(ann.Id, "x", CancellationToken.None);

        Assert.Equal(NicknameChangeStatus.Invalid, result.Status);
        Assert.False(string.IsNullOrWhiteSpace(result.Error));
        Assert.Equal("Ann Smith", ann.Nickname);
        Assert.Equal(0, _users.SaveCount);
    }

    [Fact]
    public async Task An_unknown_user_is_not_found()
    {
        var result = await Handler.HandleAsync(42, "Speedy", CancellationToken.None);

        Assert.Equal(NicknameChangeStatus.NotFound, result.Status);
        Assert.Equal(0, _users.SaveCount);
    }
}
