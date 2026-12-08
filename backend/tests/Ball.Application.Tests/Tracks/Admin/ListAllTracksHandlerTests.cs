using Ball.Application.Tracks.Admin;
using static Ball.Application.Tests.Tracks.Admin.AdminTrackTestData;

namespace Ball.Application.Tests.Tracks.Admin;

public class ListAllTracksHandlerTests
{
    private readonly InMemoryTrackRepository _store = new();
    private ListAllTracksHandler Handler => new(_store);

    [Fact]
    public async Task Drafts_and_published_tracks_are_all_listed_alphabetically_ignoring_case()
    {
        _store.Seed(Published("ring"));
        _store.Seed(Draft("Oval"));
        _store.Seed(Draft("Grand Tour"));

        var result = await Handler.HandleAsync(CancellationToken.None);

        Assert.Equal(["Grand Tour", "Oval", "ring"], result.Select(t => t.Name));
    }

    [Fact]
    public async Task Each_entry_tells_whether_the_track_is_published()
    {
        var draft = _store.Seed(Draft("Oval"));
        var published = _store.Seed(Published("Ring"));

        var result = await Handler.HandleAsync(CancellationToken.None);

        Assert.Equal(new AdminTrackSummary(draft, "Oval", Created, false), result[0]);
        Assert.Equal(new AdminTrackSummary(published, "Ring", Created, true), result[1]);
    }
}
