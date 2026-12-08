using Ball.Application.Tracks.Admin;
using static Ball.Application.Tests.Tracks.Admin.AdminTrackTestData;

namespace Ball.Application.Tests.Tracks.Admin;

public class GetAdminTrackHandlerTests
{
    private readonly InMemoryTrackRepository _store = new();
    private GetAdminTrackHandler Handler => new(_store);

    [Fact]
    public async Task A_draft_is_returned_with_its_working_definition()
    {
        var id = _store.Seed(Draft("Oval"));

        var track = await Handler.HandleAsync(id, CancellationToken.None);

        Assert.Equal(new AdminTrackDetails(id, "Oval", Definition, false, null, Created, Created), track);
    }

    [Fact]
    public async Task An_edited_published_track_gives_the_working_definition_not_the_published_one()
    {
        var published = Published("Oval");
        published.Update("Oval", OtherDefinition, Now);
        var id = _store.Seed(published);

        var track = await Handler.HandleAsync(id, CancellationToken.None);

        Assert.Equal(OtherDefinition, track!.Definition);
        Assert.True(track.IsPublished);
        Assert.Equal(Created, track.PublishedAt);
    }

    [Fact]
    public async Task An_unknown_id_gives_nothing()
    {
        Assert.Null(await Handler.HandleAsync(42, CancellationToken.None));
    }
}
