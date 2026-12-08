namespace Ball.Application.Tracks.Admin;

/// <summary>Lists every track, drafts included, alphabetically by name (case-insensitive).</summary>
public sealed class ListAllTracksHandler(ITrackStore tracks)
{
    public async Task<IReadOnlyList<AdminTrackSummary>> HandleAsync(CancellationToken cancellationToken)
    {
        var summaries = await tracks.ListAllSummariesAsync(cancellationToken);
        return summaries.OrderBy(t => t.Name, StringComparer.OrdinalIgnoreCase).ToList();
    }
}
