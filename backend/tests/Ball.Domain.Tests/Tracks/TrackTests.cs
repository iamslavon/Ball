using Ball.Domain.Tracks;

namespace Ball.Domain.Tests.Tracks;

public class TrackTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);
    private const string Definition = """{"name":"Oval","gates":[]}""";

    [Fact]
    public void Create_keeps_name_and_definition()
    {
        var track = Track.Create("Oval", Definition, Now);

        Assert.Equal("Oval", track.Name);
        Assert.Equal(Definition, track.Definition);
    }

    [Fact]
    public void A_new_track_is_created_and_updated_at_the_given_moment()
    {
        var track = Track.Create("Oval", Definition, Now);

        Assert.Equal(Now, track.CreatedAt);
        Assert.Equal(Now, track.UpdatedAt);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void A_track_must_have_a_name(string? name)
    {
        Assert.ThrowsAny<ArgumentException>(() => Track.Create(name!, Definition, Now));
    }

    [Fact]
    public void A_name_may_be_up_to_the_maximum_length()
    {
        var name = new string('a', Track.MaxNameLength);

        Assert.Equal(name, Track.Create(name, Definition, Now).Name);
    }

    [Fact]
    public void A_name_longer_than_the_maximum_is_rejected()
    {
        var name = new string('a', Track.MaxNameLength + 1);

        Assert.ThrowsAny<ArgumentException>(() => Track.Create(name, Definition, Now));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    public void A_track_must_have_a_definition(string? definition)
    {
        Assert.ThrowsAny<ArgumentException>(() => Track.Create("Oval", definition!, Now));
    }

    [Theory]
    [InlineData("not json")]
    [InlineData("[1, 2]")]
    [InlineData("\"Oval\"")]
    public void A_definition_must_be_a_json_object(string definition)
    {
        Assert.ThrowsAny<ArgumentException>(() => Track.Create("Oval", definition, Now));
    }

    [Fact]
    public void A_new_track_is_not_published()
    {
        var track = Track.Create("Oval", Definition, Now);

        Assert.False(track.IsPublished);
        Assert.Null(track.PublishedDefinition);
        Assert.Null(track.PublishedAt);
    }

    [Fact]
    public void Update_changes_name_definition_and_update_time_but_not_creation_time()
    {
        var track = Track.Create("Oval", Definition, Now);
        var later = Now.AddHours(1);

        track.Update("Big Oval", """{"gates":[1]}""", later);

        Assert.Equal("Big Oval", track.Name);
        Assert.Equal("""{"gates":[1]}""", track.Definition);
        Assert.Equal(Now, track.CreatedAt);
        Assert.Equal(later, track.UpdatedAt);
    }

    [Theory]
    [InlineData("", Definition)]
    [InlineData("Oval", "not json")]
    public void Update_rejects_what_create_rejects(string name, string definition)
    {
        var track = Track.Create("Oval", Definition, Now);

        Assert.ThrowsAny<ArgumentException>(() => track.Update(name, definition, Now.AddHours(1)));
        Assert.Equal("Oval", track.Name);
        Assert.Equal(Definition, track.Definition);
    }

    [Fact]
    public void Publishing_makes_the_current_definition_the_published_one()
    {
        var track = Track.Create("Oval", Definition, Now);
        var later = Now.AddHours(1);

        track.Publish(later);

        Assert.True(track.IsPublished);
        Assert.Equal(Definition, track.PublishedDefinition);
        Assert.Equal(later, track.PublishedAt);
    }

    [Fact]
    public void Editing_a_published_track_does_not_change_what_players_get_until_it_is_published_again()
    {
        var track = Track.Create("Oval", Definition, Now);
        track.Publish(Now);

        track.Update("Oval", """{"gates":[1]}""", Now.AddHours(1));
        Assert.Equal(Definition, track.PublishedDefinition);

        track.Publish(Now.AddHours(2));
        Assert.Equal("""{"gates":[1]}""", track.PublishedDefinition);
        Assert.Equal(Now.AddHours(2), track.PublishedAt);
    }
}
