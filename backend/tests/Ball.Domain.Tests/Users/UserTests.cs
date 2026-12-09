using Ball.Domain.Users;

namespace Ball.Domain.Tests.Users;

public class UserTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void A_user_signing_in_with_google_for_the_first_time_keeps_the_google_identity()
    {
        var user = User.CreateFromGoogle("google-123", "Ann Smith", "ann@example.com", Now);

        Assert.Equal("google-123", user.GoogleSubject);
        Assert.Equal("Ann Smith", user.Name);
        Assert.Equal("ann@example.com", user.Email);
        Assert.Equal(Now, user.CreatedAt);
        Assert.Equal(Now, user.LastSignInAt);
    }

    [Fact]
    public void The_nickname_starts_as_the_google_profile_name()
    {
        var user = User.CreateFromGoogle("google-123", "  Ann Smith ", null, Now);

        Assert.Equal("Ann Smith", user.Nickname);
    }

    [Fact]
    public void A_long_google_name_is_shortened_to_fit_a_nickname()
    {
        var user = User.CreateFromGoogle("google-123", new string('a', User.MaxNicknameLength + 10), null, Now);

        Assert.Equal(new string('a', User.MaxNicknameLength), user.Nickname);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("A")]
    public void Without_a_usable_google_name_the_nickname_is_a_placeholder(string name)
    {
        var user = User.CreateFromGoogle("google-123", name, null, Now);

        Assert.Equal(User.DefaultNickname, user.Nickname);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    public void A_user_must_have_a_google_identity(string? subject)
    {
        Assert.ThrowsAny<ArgumentException>(() => User.CreateFromGoogle(subject!, "Ann", null, Now));
    }

    [Fact]
    public void Signing_in_again_refreshes_the_google_profile_but_keeps_the_chosen_nickname()
    {
        var user = User.CreateFromGoogle("google-123", "Ann", "old@example.com", Now);
        user.ChangeNickname("Speedy");

        user.RecordSignIn("Ann Smith", "new@example.com", Now.AddDays(1));

        Assert.Equal("Ann Smith", user.Name);
        Assert.Equal("new@example.com", user.Email);
        Assert.Equal("Speedy", user.Nickname);
        Assert.Equal(Now, user.CreatedAt);
        Assert.Equal(Now.AddDays(1), user.LastSignInAt);
    }

    [Fact]
    public void A_nickname_can_be_changed_and_surrounding_spaces_are_dropped()
    {
        var user = User.CreateFromGoogle("google-123", "Ann", null, Now);

        user.ChangeNickname("  Speedy Ann  ");

        Assert.Equal("Speedy Ann", user.Nickname);
    }

    [Fact]
    public void A_nickname_may_have_from_the_minimum_to_the_maximum_length()
    {
        var user = User.CreateFromGoogle("google-123", "Ann", null, Now);

        user.ChangeNickname(new string('a', User.MinNicknameLength));
        Assert.Equal(User.MinNicknameLength, user.Nickname.Length);
        user.ChangeNickname(new string('a', User.MaxNicknameLength));
        Assert.Equal(User.MaxNicknameLength, user.Nickname.Length);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("A")]
    [InlineData("tab\there")]
    [InlineData("new\nline")]
    public void An_unusable_nickname_is_rejected_and_the_old_one_stays(string? nickname)
    {
        var user = User.CreateFromGoogle("google-123", "Ann", null, Now);

        Assert.ThrowsAny<ArgumentException>(() => user.ChangeNickname(nickname!));
        Assert.Equal("Ann", user.Nickname);
    }

    [Fact]
    public void A_nickname_longer_than_the_maximum_is_rejected()
    {
        var user = User.CreateFromGoogle("google-123", "Ann", null, Now);

        Assert.ThrowsAny<ArgumentException>(() => user.ChangeNickname(new string('a', User.MaxNicknameLength + 1)));
    }
}
